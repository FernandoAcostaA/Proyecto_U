<?php

namespace App\Services\Notificaciones;

use App\Jobs\EnviarNotificacionJob;
use App\Models\Cita;
use App\Models\Cliente;
use App\Models\Recordatorio;
use App\Services\Notificaciones\Canales\CanalNotificacion;
use App\Services\Notificaciones\Canales\EmailCanal;
use App\Services\Notificaciones\Canales\WhatsAppCanal;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class NotificacionService
{
    public function programarConfirmacion(Cita $cita): Recordatorio
    {
        return $this->crearSiNoExiste(
            $cita,
            Recordatorio::TIPO_CONFIRMACION,
            canalPreferido: Recordatorio::CANAL_WHATSAPP,
        );
    }

    public function programarRecordatorio(Cita $cita): ?Recordatorio
    {
        if ($cita->estado !== Cita::ESTADO_CONFIRMADA) {
            return null;
        }

        return $this->crearSiNoExiste(
            $cita,
            Recordatorio::TIPO_RECORDATORIO,
            $cita->fecha_hora_inicio->copy()->subHours($this->horasRecordatorio($cita)),
        );
    }

    public function programarVerificacion(Cita $cita, string $url): Recordatorio
    {
        $notificacion = $this->crearSiNoExiste(
            $cita,
            Recordatorio::TIPO_VERIFICACION,
            metadata: ['url_verificacion' => $url],
            encolar: false,
        );

        return $this->enviar($notificacion);
    }

    public function enviar(Recordatorio $notificacion): Recordatorio
    {
        if ($notificacion->estado !== Recordatorio::ESTADO_PENDIENTE) {
            return $notificacion;
        }

        $lock = Cache::lock("notificacion:{$notificacion->id}", 300);

        if (! $lock->get()) {
            return $notificacion->fresh() ?? $notificacion;
        }

        try {
            $notificacion->refresh();

            if ($notificacion->estado !== Recordatorio::ESTADO_PENDIENTE) {
                return $notificacion;
            }

            return $this->enviarNotificacion($notificacion);
        } finally {
            $lock->release();
        }
    }

    protected function enviarNotificacion(Recordatorio $notificacion): Recordatorio
    {
        $notificacion->loadMissing('cita.cliente', 'cita.empleado', 'cita.servicio');
        $cita = $notificacion->cita;

        if (! $cita) {
            return $this->marcarError($notificacion, 'La notificacion no tiene una cita asociada.');
        }

        $motivoCancelacion = $this->motivoNoEnvio($notificacion, $cita);

        if ($motivoCancelacion) {
            return $this->marcarCancelada($notificacion, $motivoCancelacion);
        }

        [$canal, $destino] = $this->resolverCanal($cita->cliente, $notificacion->canal);

        if (! $destino) {
            return $this->marcarError($notificacion, 'El cliente no tiene un destino de contacto configurado.');
        }

        $notificacion->increment('intentos');
        $notificacion->refresh();

        [$asunto, $mensaje] = $this->construirMensaje($notificacion);

        try {
            $resultado = $this->canal($canal)->enviar($notificacion, $destino, $asunto, $mensaje);

            $notificacion->update([
                'canal' => $canal,
                'destino' => $destino,
                'proveedor' => $resultado->proveedor,
                'id_externo' => $resultado->idExterno,
                'costo_estimado' => $resultado->costo,
                'asunto' => $asunto,
                'mensaje' => $mensaje,
                'estado' => Recordatorio::ESTADO_ENVIADO,
                'fecha_envio_real' => now(),
                'error' => null,
            ]);
        } catch (Throwable $e) {
            Log::error('No se pudo enviar la notificacion', [
                'recordatorio_id' => $notificacion->id,
                'canal' => $canal,
                'intentos' => $notificacion->intentos,
                'error' => $e->getMessage(),
            ]);

            $this->marcarError($notificacion, $e->getMessage(), reintentar: true);
        }

        return $notificacion->fresh();
    }

    public function cancelarPendientes(Cita $cita): int
    {
        return $cita->recordatorios()
            ->where('estado', Recordatorio::ESTADO_PENDIENTE)
            ->update([
                'estado' => Recordatorio::ESTADO_CANCELADO,
                'error' => 'Cancelada porque la cita ya no esta activa.',
            ]);
    }

    public function horasRecordatorio(Cita $cita): int
    {
        $horas = config('blackhound.recordatorio_horas_antes', 24);

        if (is_callable($horas)) {
            return (int) $horas($cita);
        }

        return (int) $horas;
    }

    protected function crearSiNoExiste(
        Cita $cita,
        string $tipo,
        ?Carbon $programada = null,
        array $metadata = [],
        ?string $canalPreferido = null,
        bool $encolar = true,
    ): Recordatorio {
        $existente = $cita->recordatorios()
            ->where('tipo', $tipo)
            ->where('estado', '!=', Recordatorio::ESTADO_CANCELADO)
            ->first();

        if ($existente) {
            return $existente;
        }

        $cita->loadMissing('cliente');
        [$canal, $destino] = $this->resolverCanal($cita->cliente, $canalPreferido);

        $programada ??= now();
        $programada = $programada->isPast() ? now() : $programada;

        $notificacion = Recordatorio::create([
            'cita_id' => $cita->id,
            'tipo' => $tipo,
            'canal' => $canal,
            'destino' => $destino,
            'fecha_envio_programada' => $programada,
            'estado' => Recordatorio::ESTADO_PENDIENTE,
            'respuesta_token' => $tipo === Recordatorio::TIPO_RECORDATORIO ? Str::random(64) : null,
            'metadata' => $metadata === [] ? null : $metadata,
        ]);

        if ($encolar) {
            EnviarNotificacionJob::dispatch($notificacion->fresh())
                ->delay($programada);
        }

        return $notificacion;
    }

    protected function motivoNoEnvio(Recordatorio $notificacion, Cita $cita): ?string
    {
        if (in_array($cita->estado, [
            Cita::ESTADO_CANCELADA,
            Cita::ESTADO_COMPLETADA,
            Cita::ESTADO_NO_ASISTIO,
        ], true)) {
            return 'La cita ya no esta activa.';
        }

        if ($notificacion->tipo === Recordatorio::TIPO_VERIFICACION) {
            if ($cita->estado !== Cita::ESTADO_PENDIENTE_VERIFICACION) {
                return 'La reserva ya no esta pendiente de verificacion.';
            }

            if (! $cita->verificacion_expira_en || $cita->verificacion_expira_en->isPast()) {
                return 'El enlace de verificacion expiro.';
            }

            return null;
        }

        if ($cita->fecha_hora_inicio?->isPast()) {
            return 'La cita ya ocurrio.';
        }

        if (
            $notificacion->tipo === Recordatorio::TIPO_RECORDATORIO
            && $cita->estado !== Cita::ESTADO_CONFIRMADA
        ) {
            return 'La cita aun no esta confirmada.';
        }

        if (! $cita->requireReminder()) {
            return 'La cita no admite recordatorios.';
        }

        return null;
    }

    /**
     * @return array{0:string, 1:?string}
     */
    protected function resolverCanal(?Cliente $cliente, ?string $canalPreferido = null): array
    {
        $preferido = $canalPreferido ?: (string) config('blackhound.notificacion_canal_default', Recordatorio::CANAL_EMAIL);
        $email = $cliente?->email;
        $telefono = $cliente?->telefono;

        if ($preferido === Recordatorio::CANAL_EMAIL) {
            if ($email) {
                return [Recordatorio::CANAL_EMAIL, $email];
            }

            if ($telefono) {
                return [Recordatorio::CANAL_WHATSAPP, $telefono];
            }
        }

        if ($preferido === Recordatorio::CANAL_WHATSAPP) {
            if ($telefono) {
                return [Recordatorio::CANAL_WHATSAPP, $telefono];
            }

            if ($email) {
                return [Recordatorio::CANAL_EMAIL, $email];
            }
        }

        return [$preferido, null];
    }

    protected function canal(string $canal): CanalNotificacion
    {
        return match ($canal) {
            Recordatorio::CANAL_EMAIL => new EmailCanal,
            Recordatorio::CANAL_WHATSAPP => new WhatsAppCanal,
            default => throw new \InvalidArgumentException("Canal de notificacion no soportado: {$canal}"),
        };
    }

    /**
     * @return array{0:string, 1:string}
     */
    protected function construirMensaje(Recordatorio $notificacion): array
    {
        $cita = $notificacion->cita;
        $cliente = $cita->cliente?->nombre ?? 'cliente';
        $servicio = $cita->servicio?->nombre ?? 'servicio';
        $empleado = $cita->empleado?->nombre ?? 'barbero';
        $fecha = $cita->fecha_hora_inicio?->format('d/m/Y') ?? '';
        $hora = $cita->fecha_hora_inicio?->format('H:i') ?? '';
        $total = 'Bs '.number_format((float) ($cita->servicio?->precio ?? 0), 2, '.', ',');

        return match ($notificacion->tipo) {
            Recordatorio::TIPO_CONFIRMACION => [
                'Reserva confirmada - Blackhound',
                "Hola {$cliente}, tu reserva en Blackhound fue realizada y confirmada. ".
                "Servicio: {$servicio}. Barbero: {$empleado}. Fecha: {$fecha} a las {$hora}. ".
                "Total: {$total}. Te esperamos.",
            ],
            Recordatorio::TIPO_RECORDATORIO => [
                'Recordatorio de tu cita - Blackhound',
                $this->mensajeRecordatorio($notificacion, $cliente, $servicio, $empleado, $fecha, $hora),
            ],
            Recordatorio::TIPO_VERIFICACION => [
                'Confirma tu reserva - Blackhound',
                "Hola {$cliente}, confirma tu reserva de {$servicio} con {$empleado} ".
                "para el {$fecha} a las {$hora}. ".
                'Enlace: '.($notificacion->metadata['url_verificacion'] ?? ''),
            ],
            default => [
                'Notificacion - Blackhound',
                "Hola {$cliente}, tienes una novedad sobre tu cita de {$servicio} con {$empleado} ".
                "para el {$fecha} a las {$hora}.",
            ],
        };
    }

    protected function mensajeRecordatorio(
        Recordatorio $notificacion,
        string $cliente,
        string $servicio,
        string $empleado,
        string $fecha,
        string $hora,
    ): string {
        $base = "Hola {$cliente}, te recordamos que tu cita de {$servicio} con {$empleado} ".
            "es el {$fecha} a las {$hora}. Te esperamos en Blackhound.";

        if (! $notificacion->respuesta_token) {
            return $base;
        }

        $confirmar = route('publico.citas.notificacion.responder', [
            'token' => $notificacion->respuesta_token,
            'accion' => Recordatorio::RESPUESTA_CONFIRMAR,
        ]);
        $cancelar = route('publico.citas.notificacion.responder', [
            'token' => $notificacion->respuesta_token,
            'accion' => Recordatorio::RESPUESTA_CANCELAR,
        ]);

        return $base." Confirma aqui: {$confirmar} Cancela aqui: {$cancelar}";
    }

    protected function marcarError(
        Recordatorio $notificacion,
        string $error,
        bool $reintentar = false,
    ): Recordatorio {
        $maximos = max(1, (int) config('blackhound.notificacion_intentos_max', 6));

        if ($reintentar && $notificacion->intentos < $maximos) {
            $minutos = max(1, (int) config('blackhound.notificacion_reintento_minutos', 5));

            $notificacion->update([
                'estado' => Recordatorio::ESTADO_PENDIENTE,
                'error' => $error,
                'fecha_envio_programada' => now()->addMinutes($minutos * max(1, $notificacion->intentos)),
            ]);

            return $notificacion->fresh();
        }

        $notificacion->update([
            'estado' => Recordatorio::ESTADO_ERROR,
            'error' => $error,
        ]);

        return $notificacion->fresh();
    }

    protected function marcarCancelada(Recordatorio $notificacion, string $motivo): Recordatorio
    {
        $notificacion->update([
            'estado' => Recordatorio::ESTADO_CANCELADO,
            'error' => $motivo,
        ]);

        return $notificacion->fresh();
    }
}
