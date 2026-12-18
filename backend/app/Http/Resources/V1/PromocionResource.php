<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PromocionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nombre' => $this->nombre,
            'servicio_id' => $this->servicio_id,
            'servicio' => new ServicioPublicoResource($this->whenLoaded('servicio')),
            'fecha_inicio' => $this->fecha_inicio?->toDateString(),
            'fecha_fin' => $this->fecha_fin?->toDateString(),
            'porcentaje_descuento' => $this->porcentaje_descuento,
            'activo' => $this->activo,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
