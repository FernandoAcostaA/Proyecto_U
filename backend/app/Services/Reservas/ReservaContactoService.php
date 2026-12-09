<?php

namespace App\Services\Reservas;

use App\Models\Cita;
use App\Models\Cliente;
use App\Support\TelefonoBolivia;
use Illuminate\Validation\ValidationException;

/**
 * Impide que un mismo correo o telefono tenga mas de una reserva activa.
 */
class ReservaContactoService
{
    public const ESTADOS_ACTIVOS = [
        Cita::ESTADO_PENDIENTE_VERIFICACION,
        Cita::ESTADO_PENDIENTE,
        Cita::ESTADO_CONFIRMADA,
    ];

    public function validarSinReservaActiva(Cliente $cliente, ?string $campo = null): void
    {
        $conflictos = $this->conflictos($cliente);

        if ($conflictos === []) {
            return;
        }

        $campo ??= $conflictos[0];

        throw ValidationException::withMessages([
            $campo => $this->mensaje($conflictos),
        ]);
    }

    /**
     * @return list<'email'|'telefono'>
     */
    public function conflictos(Cliente $cliente): array
    {
        $activas = Cita::query()
            ->whereIn('estado', self::ESTADOS_ACTIVOS)
            ->where('fecha_hora_inicio', '>=', now());

        $conflictos = [];

        $telefono = TelefonoBolivia::normalizar($cliente->telefono);

        if ($telefono) {
            if ((clone $activas)
                ->whereHas('cliente', fn ($query) => $query->where('telefono', $telefono))
                ->exists()) {
                $conflictos[] = 'telefono';
            }
        }

        if ($cliente->email) {
            $email = mb_strtolower(trim($cliente->email));

            if ((clone $activas)
                ->whereHas('cliente', fn ($query) => $query->whereRaw('LOWER(email) = ?', [$email]))
                ->exists()) {
                $conflictos[] = 'email';
            }
        }

        return $conflictos;
    }

    /**
     * @param  list<'email'|'telefono'>  $conflictos
     */
    protected function mensaje(array $conflictos): string
    {
        if (count($conflictos) > 1) {
            return 'Ya existe una reserva activa con este correo o telefono. Cancelala o espera a que se complete antes de reservar nuevamente.';
        }

        return $conflictos[0] === 'email'
            ? 'Ya existe una reserva activa con este correo. Cancelala o espera a que se complete antes de reservar nuevamente.'
            : 'Ya existe una reserva activa con este telefono. Cancelala o espera a que se complete antes de reservar nuevamente.';
    }
}
