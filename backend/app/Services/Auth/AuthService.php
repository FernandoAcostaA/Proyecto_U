<?php

namespace App\Services\Auth;

use App\Models\Rol;
use App\Models\Usuario;
use App\Services\Clientes\ClienteService;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Logica de negocio de autenticacion y registro.
 * Controllers delgados: toda la logica vive aca.
 */
class AuthService
{
    public function __construct(protected ClienteService $clientes) {}

    /**
     * Registra un cliente final: reutiliza su ficha si ya existe y crea su acceso.
     */
    public function register(array $data): array
    {
        $resultado = DB::transaction(function () use ($data) {
            $cliente = $this->clientes->resolverParaRegistro($data);
            $cliente->aceptarConsentimiento();

            $usuario = Usuario::create([
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
                'rol_id' => Rol::where('nombre', Rol::CLIENTE)->firstOrFail()->id,
            ]);

            $cliente->update(['usuario_id' => $usuario->id]);

            return [
                'usuario' => $usuario->load('rol', 'cliente', 'empleado'),
                'cliente' => $cliente->fresh(),
                'token' => $this->issueToken($usuario),
            ];
        });

        try {
            $resultado['usuario']->sendEmailVerificationNotification();
        } catch (Throwable $e) {
            Log::error('No se pudo enviar la verificacion de correo', [
                'usuario_id' => $resultado['usuario']->id,
                'error' => $e->getMessage(),
            ]);
        }

        return $resultado;
    }

    public function login(array $data): array
    {
        $usuario = Usuario::with('empleado')->where('email', $data['email'])->first();

        if (! $usuario || ! Hash::check($data['password'], $usuario->password)) {
            throw new AuthenticationException('Credenciales invalidas.');
        }

        if ($usuario->empleado && ! $usuario->empleado->activo) {
            throw new AuthenticationException('Tu cuenta de barbero esta desactivada.');
        }

        return [
            'usuario' => $usuario->load('rol', 'cliente', 'empleado'),
            'token' => $this->issueToken($usuario),
        ];
    }

    public function logout(Usuario $usuario): void
    {
        $usuario->currentAccessToken()->delete();
    }

    /**
     * Genera un token Sanctum para el usuario autenticado.
     */
    protected function issueToken(Usuario $usuario): string
    {
        return $usuario->createToken('blackhound-token', [$usuario->rolNombre() ?? Rol::CLIENTE])->plainTextToken;
    }
}
