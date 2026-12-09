<?php

namespace App\Services\Reservas;

use App\Models\Cita;
use App\Models\Recordatorio;
use App\Models\Rol;
use App\Models\Usuario;
use App\Services\Citas\CitaService;
use App\Services\Clientes\ClienteService;
use App\Services\Notificaciones\NotificacionService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * Reserva publica con doble opt-in: la cita queda en
 * `pendiente_verificacion` hasta que el cliente abre el enlace enviado
 * por correo o WhatsApp (tambien se devuelve para pruebas).
 */
class ReservaPublicaService
{
    public function __construct(
        protected CitaService $citas,
        protected NotificacionService $notificaciones,
        protected ClienteService $clientes,
        protected ReservaContactoService $contactos,
    ) {}

    /**
     * @return array{cita:Cita, token:string, url:string, expira_en:Carbon, telefono:string}
     */
    public function crear(array $data): array
    {
        $resultado = DB::transaction(function () use ($data) {
            Cita::expirarVerificacionesPendientes();

            $cliente = $this->clientes->resolverParaReserva($data);

            $cliente->aceptarConsentimiento();

            $this->contactos->validarSinReservaActiva($cliente);

            $cita = $this->citas->crear(
                [...$data, 'cliente_id' => $cliente->id],
                Cita::ESTADO_PENDIENTE_VERIFICACION,
                false,
            );

            $token = Str::random(64);
            $expiraEn = now()->addMinutes((int) config('blackhound.reserva_verificacion_minutos', 30));

            $cita->update([
                'verificacion_token' => $token,
                'verificacion_expira_en' => $expiraEn,
            ]);

            return [
                'cita' => $cita,
                'token' => $token,
                'url' => route('publico.citas.confirmar', ['token' => $token]),
                'expira_en' => $expiraEn,
                'telefono' => $cliente->telefono,
            ];
        });

        $this->notificaciones->programarVerificacion($resultado['cita'], $resultado['url']);

        Log::info('Reserva publica pendiente de verificacion.', [
            'cita_id' => $resultado['cita']->id,
            'telefono' => $resultado['telefono'],
            'enlace' => $resultado['url'],
            'expira_en' => $resultado['expira_en']->toIso8601String(),
        ]);

        $resultado['cita'] = $resultado['cita']->fresh(['cliente', 'empleado', 'servicio', 'tipoCorte']);

        return $resultado;
    }

    public function confirmar(string $token): Cita
    {
        $cita = Cita::where('verificacion_token', $token)->first();

        if (! $cita) {
            abort(404, 'El enlace de verificacion no es valido.');
        }

        if ($cita->estado === Cita::ESTADO_CONFIRMADA) {
            throw ValidationException::withMessages([
                'token' => 'La cita ya fue confirmada.',
            ]);
        }

        if ($cita->estado !== Cita::ESTADO_PENDIENTE_VERIFICACION) {
            abort(404, 'La reserva ya no esta pendiente de verificacion.');
        }

        if (! $cita->verificacion_expira_en || $cita->verificacion_expira_en->isPast()) {
            $cita->update([
                'estado' => Cita::ESTADO_CANCELADA,
                'verificacion_token' => null,
                'verificacion_expira_en' => null,
            ]);

            abort(410, 'El enlace de verificacion expiro.');
        }

        DB::transaction(function () use ($cita) {
            $this->citas->cambiarEstado($cita, Cita::ESTADO_CONFIRMADA);

            $cita->loadMissing('cliente');
            $cliente = $cita->cliente;

            if ($cliente?->email && ! $cliente->usuario_id) {
                $usuario = Usuario::where('email', $cliente->email)
                    ->whereHas('rol', fn ($query) => $query->where('nombre', Rol::CLIENTE))
                    ->first();

                if ($usuario) {
                    $cliente = $this->clientes->vincularUsuario($cliente, $usuario);
                    $cita->refresh();
                    $cita->load('cliente');
                }
            }

            $cuentaToken = $cliente?->email && ! $cliente->usuario_id
                ? Str::random(64)
                : null;

            $cita->update([
                'verificacion_expira_en' => null,
                'cuenta_token' => $cuentaToken,
                'cuenta_token_expira_en' => $cuentaToken
                    ? now()->addHours((int) config('blackhound.cuenta_token_horas', 24))
                    : null,
            ]);
        });

        $confirmacion = $cita->recordatorios()
            ->where('tipo', Recordatorio::TIPO_CONFIRMACION)
            ->where('estado', Recordatorio::ESTADO_PENDIENTE)
            ->latest()
            ->first();

        if ($confirmacion) {
            $this->notificaciones->enviar($confirmacion);
        }

        return $cita->fresh(['cliente', 'empleado', 'servicio', 'tipoCorte']);
    }

    public function buscarPorTokenVerificacion(string $token): ?Cita
    {
        return Cita::where('verificacion_token', $token)->first();
    }

    /**
     * @return array{email:?string, nombre:?string, puede_crear:bool, motivo:?string}
     */
    public function infoCuenta(string $token): array
    {
        $cita = $this->citaPorCuentaToken($token);
        $cliente = $cita->cliente;
        $email = $cliente?->email;

        if (! $email) {
            return [
                'email' => null,
                'nombre' => $cliente?->nombre,
                'puede_crear' => false,
                'motivo' => 'sin_email',
            ];
        }

        if ($cliente->usuario_id) {
            return [
                'email' => $email,
                'nombre' => $cliente->nombre,
                'puede_crear' => false,
                'motivo' => 'ya_tiene_cuenta',
            ];
        }

        if (Usuario::where('email', $email)->exists()) {
            return [
                'email' => $email,
                'nombre' => $cliente->nombre,
                'puede_crear' => false,
                'motivo' => 'ya_existe',
            ];
        }

        return [
            'email' => $email,
            'nombre' => $cliente->nombre,
            'puede_crear' => true,
            'motivo' => null,
        ];
    }

    public function crearCuenta(string $token, array $data): Usuario
    {
        $usuario = DB::transaction(function () use ($token, $data) {
            $cita = $this->citaPorCuentaToken($token, lock: true);
            $cliente = $cita->cliente;
            $email = $cliente?->email;

            if (! $email) {
                throw ValidationException::withMessages([
                    'email' => 'La reserva no tiene un correo registrado.',
                ]);
            }

            if ($cliente->usuario_id) {
                throw ValidationException::withMessages([
                    'email' => 'Ya tienes una cuenta asociada a esta reserva.',
                ]);
            }

            if (Usuario::where('email', $email)->exists()) {
                throw ValidationException::withMessages([
                    'email' => 'Ya existe una cuenta con este correo. Inicia sesion.',
                ]);
            }

            $usuario = Usuario::create([
                'email' => $email,
                'password' => Hash::make($data['password']),
                'rol_id' => Rol::where('nombre', Rol::CLIENTE)->firstOrFail()->id,
            ]);

            $this->clientes->vincularUsuario($cliente, $usuario);

            $cita->update([
                'cuenta_token' => null,
                'cuenta_token_expira_en' => null,
            ]);

            return $usuario->load('rol', 'cliente');
        });

        try {
            $usuario->sendEmailVerificationNotification();
        } catch (Throwable $e) {
            Log::error('No se pudo enviar la verificacion de correo', [
                'usuario_id' => $usuario->id,
                'error' => $e->getMessage(),
            ]);
        }

        return $usuario;
    }

    public function expirarPendientes(): int
    {
        return Cita::expirarVerificacionesPendientes();
    }

    protected function citaPorCuentaToken(string $token, bool $lock = false): Cita
    {
        $query = Cita::where('cuenta_token', $token)->with('cliente');

        if ($lock) {
            $query->lockForUpdate();
        }

        $cita = $query->first();

        if (! $cita) {
            abort(404, 'El enlace de cuenta no es valido.');
        }

        if (! $cita->cuenta_token_expira_en || $cita->cuenta_token_expira_en->isPast()) {
            abort(410, 'El enlace para crear la cuenta expiro.');
        }

        if ($cita->estado !== Cita::ESTADO_CONFIRMADA) {
            abort(404, 'La reserva no esta confirmada.');
        }

        return $cita;
    }
}
