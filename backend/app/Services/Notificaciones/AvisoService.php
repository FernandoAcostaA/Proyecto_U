<?php

namespace App\Services\Notificaciones;

use App\Models\Cita;
use App\Models\Rol;
use App\Models\Usuario;
use App\Notifications\CitaCanceladaNotification;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use Throwable;

class AvisoService
{
    public function citaCanceladaPorCliente(Cita $cita, string $origen): void
    {
        $cita->loadMissing(['empleado.usuario', 'cliente', 'servicio']);

        $destinatarios = $this->administradores();

        if ($cita->empleado?->usuario) {
            $destinatarios->push($cita->empleado->usuario);
        }

        $destinatarios = $destinatarios
            ->filter()
            ->unique('id')
            ->values();

        if ($destinatarios->isEmpty()) {
            return;
        }

        try {
            Notification::send(
                $destinatarios,
                new CitaCanceladaNotification($cita, $origen),
            );
        } catch (Throwable $e) {
            Log::error('No se pudo crear el aviso interno de cancelacion', [
                'cita_id' => $cita->id,
                'origen' => $origen,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * @return Collection<int, Usuario>
     */
    protected function administradores(): Collection
    {
        return Usuario::query()
            ->whereHas('rol', fn ($query) => $query->where('nombre', Rol::ADMIN))
            ->get();
    }
}
