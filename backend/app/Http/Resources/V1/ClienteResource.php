<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ClienteResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nombre' => $this->nombre,
            'telefono' => $this->telefono,
            'email' => $this->email,
            'consentimiento_aceptado' => $this->consentimiento_aceptado,
            'consentimiento_en' => $this->consentimiento_en?->toIso8601String(),
            'consentimiento_version' => $this->consentimiento_version,
            'citas_count' => $this->whenCounted('citas'),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
