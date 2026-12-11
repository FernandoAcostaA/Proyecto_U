<?php

namespace App\Http\Resources\V1;

use App\Models\Cita;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CitaClienteResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'empleado' => new BarberoPublicoResource($this->whenLoaded('empleado')),
            'servicio' => new ServicioPublicoResource($this->whenLoaded('servicio')),
            'tipo_corte' => new TipoCorteResource($this->whenLoaded('tipoCorte')),
            'fecha_hora_inicio' => $this->fecha_hora_inicio?->toIso8601String(),
            'fecha_hora_fin' => $this->fecha_hora_fin?->toIso8601String(),
            'estado' => $this->estado,
            'calificacion' => new CalificacionResource($this->whenLoaded('calificacion')),
            'calificacion_token' => $this->calificacion_token,
            'enlace_calificacion' => $this->when(
                $this->estado === Cita::ESTADO_COMPLETADA && $this->calificacion_token,
                fn () => url('api/v1/calificaciones/publica/'.$this->calificacion_token)
            ),
        ];
    }
}
