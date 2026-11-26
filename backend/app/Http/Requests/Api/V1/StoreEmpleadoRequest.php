<?php

namespace App\Http\Requests\Api\V1;

use App\Support\TelefonoBolivia;
use Illuminate\Foundation\Http\FormRequest;

class StoreEmpleadoRequest extends FormRequest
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
    }

    public function rules(): array
    {
        $required = $this->isMethod('patch') ? 'sometimes' : 'required';

        return [
            'nombre' => [$required, 'string', 'max:255'],
            'telefono' => ['nullable', 'string', 'regex:/^[67]\d{7}$/'],
            'comision_base' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'fecha_ingreso' => [$required, 'date'],
            'activo' => ['sometimes', 'boolean'],
            'usuario_id' => ['nullable', 'integer', 'exists:usuarios,id'],
            'servicios' => ['sometimes', 'array'],
            'servicios.*' => ['integer', 'exists:servicios,id'],
            'horarios' => ['sometimes', 'array'],
            'horarios.*.dia_semana' => ['required', 'integer', 'between:0,6'],
            'horarios.*.hora_inicio' => ['required', 'date_format:H:i'],
            'horarios.*.hora_fin' => ['required', 'date_format:H:i', 'after:horarios.*.hora_inicio'],
        ];
    }

    public function messages(): array
    {
        return [
            'telefono.regex' => 'Ingresa un celular de Bolivia de 8 digitos (ej. 78138207).',
        ];
    }
}
