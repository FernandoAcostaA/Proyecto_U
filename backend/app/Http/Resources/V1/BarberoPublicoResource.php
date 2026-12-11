<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BarberoPublicoResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nombre' => $this->nombre,
            'foto' => $this->fotoUrl(),
            'calificacion_promedio' => $this->calificacionPromedio(),
            'calificacion_barbero_promedio' => $this->calificacionBarberoPromedio(),
            'calificacion_atencion_promedio' => $this->calificacionAtencionPromedio(),
            'total_calificaciones' => $this->totalCalificaciones(),
            'servicios' => ServicioPublicoResource::collection($this->whenLoaded('servicios')),
        ];
    }

    protected function calificacionPromedio(): ?float
    {
        if (! array_key_exists('calificaciones_avg_estrellas', $this->resource->getAttributes())) {
            return null;
        }

        return round((float) ($this->calificaciones_avg_estrellas ?? 0), 2);
    }

    protected function calificacionBarberoPromedio(): ?float
    {
        if (! array_key_exists('calificaciones_avg_estrellas_barbero', $this->resource->getAttributes())) {
            return null;
        }

        return round((float) ($this->calificaciones_avg_estrellas_barbero ?? 0), 2);
    }

    protected function calificacionAtencionPromedio(): ?float
    {
        if (! array_key_exists('calificaciones_avg_estrellas_atencion', $this->resource->getAttributes())) {
            return null;
        }

        return round((float) ($this->calificaciones_avg_estrellas_atencion ?? 0), 2);
    }

    protected function totalCalificaciones(): ?int
    {
        if (! array_key_exists('calificaciones_count', $this->resource->getAttributes())) {
            return null;
        }

        return (int) $this->calificaciones_count;
    }
}
