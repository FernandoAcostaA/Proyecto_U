<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UsuarioResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'email' => $this->email,
            'email_verified' => $this->hasVerifiedEmail(),
            'email_verified_at' => $this->email_verified_at?->toIso8601String(),
            'rol_id' => $this->rol_id,
            'rol' => $this->rol?->nombre,
            'rol_descripcion' => $this->rol?->descripcion,
            'cliente' => new ClienteResource($this->whenLoaded('cliente')),
            'empleado' => new EmpleadoResource($this->whenLoaded('empleado')),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
