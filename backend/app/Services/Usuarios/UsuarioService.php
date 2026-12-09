<?php

namespace App\Services\Usuarios;

use App\Models\Cliente;
use App\Models\Empleado;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Throwable;

class UsuarioService
{
    public function crear(array $data): Usuario
    {
        $usuario = DB::transaction(function () use ($data) {
            $rol = Rol::findOrFail($data['rol_id']);

            $usuario = Usuario::create([
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
                'rol_id' => $rol->id,
            ]);

            $this->vincular($usuario, $rol, $data);

            return $usuario->load('rol', 'empleado', 'cliente');
        });

        if ($usuario->isCliente() && ! $usuario->hasVerifiedEmail()) {
            try {
                $usuario->sendEmailVerificationNotification();
            } catch (Throwable $e) {
                Log::error('No se pudo enviar la verificacion de correo', [
                    'usuario_id' => $usuario->id,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        return $usuario;
    }

    public function actualizar(Usuario $usuario, array $data): Usuario
    {
        return DB::transaction(function () use ($usuario, $data) {
            $rolAnterior = $usuario->rol;
            $rol = isset($data['rol_id']) ? Rol::findOrFail($data['rol_id']) : $rolAnterior;

            $cambios = ['email' => $data['email'] ?? $usuario->email];

            if (! empty($data['password'])) {
                $cambios['password'] = Hash::make($data['password']);
            }

            if (isset($data['rol_id'])) {
                $cambios['rol_id'] = $rol->id;
            }

            $usuario->update($cambios);

            $cambiarRol = $rol->id !== $rolAnterior?->id;
            $cambiarVinculo = array_key_exists('empleado_id', $data)
                || array_key_exists('cliente_id', $data)
                || $cambiarRol;

            if ($cambiarVinculo) {
                $this->vincular($usuario, $rol, $data);
            }

            if ($cambiarRol) {
                $usuario->tokens()->delete();
            }

            return $usuario->fresh()->load('rol', 'empleado', 'cliente');
        });
    }

    protected function vincular(Usuario $usuario, Rol $rol, array $data): void
    {
        if ($rol->nombre === Rol::TRABAJADOR) {
            $empleadoId = (int) ($data['empleado_id'] ?? 0);

            Empleado::where('usuario_id', $usuario->id)
                ->when($empleadoId, fn ($query) => $query->whereKeyNot($empleadoId))
                ->update(['usuario_id' => null]);

            Cliente::where('usuario_id', $usuario->id)->update(['usuario_id' => null]);

            Empleado::whereKey($empleadoId)->update(['usuario_id' => $usuario->id]);

            return;
        }

        if ($rol->nombre === Rol::CLIENTE) {
            $clienteId = (int) ($data['cliente_id'] ?? 0);

            Cliente::where('usuario_id', $usuario->id)
                ->when($clienteId, fn ($query) => $query->whereKeyNot($clienteId))
                ->update(['usuario_id' => null]);

            Empleado::where('usuario_id', $usuario->id)->update(['usuario_id' => null]);

            Cliente::whereKey($clienteId)->update(['usuario_id' => $usuario->id]);

            return;
        }

        Empleado::where('usuario_id', $usuario->id)->update(['usuario_id' => null]);
        Cliente::where('usuario_id', $usuario->id)->update(['usuario_id' => null]);
    }
}
