<?php

namespace App\Http\Requests\Api\V1;

use App\Support\TelefonoBolivia;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class StoreReservaPublicaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('telefono')) {
            $this->merge([
                'telefono' => TelefonoBolivia::normalizar($this->input('telefono')),
            ]);
        }

        if ($this->has('email')) {
            $this->merge([
                'email' => Str::lower(trim((string) $this->input('email'))) ?: null,
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'nombre' => ['required', 'string', 'max:255'],
            'telefono' => ['required', 'string', 'regex:/^[67]\d{7}$/'],
            'email' => ['nullable', 'email', 'max:255'],
            'consentimiento' => ['required', 'accepted'],
            'website' => ['prohibited'],
            'empleado_id' => [
                'required',
                'integer',
                Rule::exists('empleados', 'id')->where('activo', true),
            ],
            'servicio_id' => ['required', 'integer', 'exists:servicios,id'],
            'tipo_corte_id' => ['nullable', 'integer', 'exists:tipos_corte,id'],
            'fecha_hora_inicio' => ['required', 'date_format:Y-m-d H:i:s', 'after:now'],
        ];
    }

    public function messages(): array
    {
        return [
            'telefono.regex' => 'Ingresa un celular de Bolivia de 8 digitos (ej. 78138207).',
            'empleado_id.exists' => 'El barbero seleccionado no esta disponible.',
        ];
    }
}
