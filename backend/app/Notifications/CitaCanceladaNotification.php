<?php

namespace App\Notifications;

use App\Models\Cita;
use Illuminate\Notifications\Notification;

class CitaCanceladaNotification extends Notification
{
    public function __construct(
        public Cita $cita,
        public string $origen,
    ) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        $this->cita->loadMissing(['cliente', 'empleado', 'servicio']);

        $cliente = $this->cita->cliente?->nombre ?? 'Un cliente';
        $servicio = $this->cita->servicio?->nombre ?? 'servicio';
        $empleado = $this->cita->empleado?->nombre ?? 'barbero';
        $fecha = $this->cita->fecha_hora_inicio?->format('d/m/Y') ?? '';
        $hora = $this->cita->fecha_hora_inicio?->format('H:i') ?? '';

        return [
            'tipo' => 'cita_cancelada',
            'titulo' => "{$cliente} canceló una cita",
            'mensaje' => "{$servicio} con {$empleado} para el {$fecha} a las {$hora}.",
            'cita_id' => $this->cita->id,
            'cliente' => $cliente,
            'servicio' => $servicio,
            'empleado' => $empleado,
            'fecha_hora_inicio' => $this->cita->fecha_hora_inicio?->toIso8601String(),
            'origen' => $this->origen,
        ];
    }
}
