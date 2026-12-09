<?php

namespace App\Services\Clientes;

use App\Models\Cita;
use App\Models\Cliente;
use App\Models\Usuario;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ClienteService
{
    public function resolverParaReserva(array $data): Cliente
    {
        return DB::transaction(function () use ($data) {
            $telefono = $data['telefono'];
            $email = $this->normalizarEmail($data['email'] ?? null);

            $cliente = Cliente::where('telefono', $telefono)->lockForUpdate()->first();

            if (! $cliente && $email) {
                $cliente = $this->buscarPorEmail($email, lock: true);

                if ($cliente) {
                    $cliente->update(['telefono' => $telefono]);
                }
            }

            if ($cliente) {
                $cambios = [];

                if (! $cliente->email && $email) {
                    $cambios['email'] = $email;
                }

                if (trim((string) $cliente->nombre) === '') {
                    $cambios['nombre'] = $data['nombre'];
                }

                if ($cambios !== []) {
                    $cliente->update($cambios);
                }

                return $cliente->fresh();
            }

            return Cliente::create([
                'nombre' => $data['nombre'],
                'telefono' => $telefono,
                'email' => $email,
            ]);
        });
    }

    public function resolverParaRegistro(array $data): Cliente
    {
        return DB::transaction(function () use ($data) {
            $telefono = $data['telefono'];
            $email = $this->normalizarEmail($data['email']);

            $clienteTelefono = Cliente::where('telefono', $telefono)->lockForUpdate()->first();
            $clienteEmail = $this->buscarPorEmail($email, lock: true);

            if ($clienteTelefono?->usuario_id) {
                throw ValidationException::withMessages([
                    'telefono' => 'Este telefono ya tiene una cuenta. Inicia sesion.',
                ]);
            }

            if ($clienteEmail?->usuario_id && $clienteEmail->id !== $clienteTelefono?->id) {
                throw ValidationException::withMessages([
                    'email' => 'Este correo ya tiene una cuenta. Inicia sesion.',
                ]);
            }

            if ($clienteTelefono && $clienteEmail && $clienteTelefono->id !== $clienteEmail->id) {
                $this->unificar($clienteTelefono, $clienteEmail);
                $clienteTelefono->refresh();
            }

            $cliente = $clienteTelefono ?: $clienteEmail;

            if (! $cliente) {
                return Cliente::create([
                    'nombre' => $data['nombre'],
                    'telefono' => $telefono,
                    'email' => $email,
                ]);
            }

            $cambios = [
                'nombre' => $data['nombre'],
                'email' => $email,
            ];

            if ($cliente->telefono !== $telefono) {
                $cambios['telefono'] = $telefono;
            }

            $cliente->update($cambios);

            return $cliente->fresh();
        });
    }

    public function vincularUsuario(Cliente $cliente, Usuario $usuario): Cliente
    {
        return DB::transaction(function () use ($cliente, $usuario) {
            $cliente->refresh();

            if ($cliente->usuario_id && (int) $cliente->usuario_id !== (int) $usuario->id) {
                throw ValidationException::withMessages([
                    'email' => 'Este cliente ya tiene una cuenta asociada.',
                ]);
            }

            $existente = Cliente::where('usuario_id', $usuario->id)
                ->whereKeyNot($cliente->id)
                ->lockForUpdate()
                ->first();

            if ($existente) {
                $this->unificar($existente, $cliente);

                $existente->update(['usuario_id' => $usuario->id]);

                return $existente->fresh();
            }

            $cliente->update(['usuario_id' => $usuario->id]);

            return $cliente->fresh();
        });
    }

    public function unificar(Cliente $principal, Cliente $duplicado): Cliente
    {
        if ($principal->is($duplicado)) {
            return $principal;
        }

        return DB::transaction(function () use ($principal, $duplicado) {
            $usuarioPrincipal = $principal->usuario_id;
            $usuarioDuplicado = $duplicado->usuario_id;

            if ($usuarioPrincipal && $usuarioDuplicado && (int) $usuarioPrincipal !== (int) $usuarioDuplicado) {
                throw ValidationException::withMessages([
                    'cliente' => 'No se pueden unificar clientes con cuentas diferentes.',
                ]);
            }

            if (! $usuarioPrincipal && $usuarioDuplicado) {
                $duplicado->update(['usuario_id' => null]);
                $principal->update(['usuario_id' => $usuarioDuplicado]);
            }

            Cita::where('cliente_id', $duplicado->id)->update([
                'cliente_id' => $principal->id,
            ]);

            $cambios = [];

            if (! $principal->telefono && $duplicado->telefono) {
                $cambios['telefono'] = $duplicado->telefono;
                $duplicado->update(['telefono' => null]);
            }

            if (! $principal->email && $duplicado->email) {
                $cambios['email'] = $duplicado->email;
            }

            if (trim((string) $principal->nombre) === '' && $duplicado->nombre) {
                $cambios['nombre'] = $duplicado->nombre;
            }

            if ($cambios !== []) {
                $principal->update($cambios);
            }

            $duplicado->delete();

            return $principal->fresh();
        });
    }

    protected function buscarPorEmail(?string $email, bool $lock = false): ?Cliente
    {
        if (! $email) {
            return null;
        }

        $query = Cliente::whereRaw('LOWER(email) = ?', [$email])->orderBy('id');

        if ($lock) {
            $query->lockForUpdate();
        }

        return $query->first();
    }

    protected function normalizarEmail(?string $email): ?string
    {
        if ($email === null || trim($email) === '') {
            return null;
        }

        return mb_strtolower(trim($email));
    }
}
