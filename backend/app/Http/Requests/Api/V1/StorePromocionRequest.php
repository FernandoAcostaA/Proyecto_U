<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;

class StorePromocionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $required = $this->isMethod('patch') ? 'sometimes' : 'required';

        return [
            'nombre' => [$required, 'string', 'max:255'],
            'servicio_id' => ['nullable', 'integer', 'exists:servicios,id'],
            'fecha_inicio' => [$required, 'date'],
            'fecha_fin' => [$required, 'date', 'after_or_equal:fecha_inicio'],
            'porcentaje_descuento' => [$required, 'numeric', 'min:1', 'max:100'],
            'activo' => ['sometimes', 'boolean'],
        ];
    }
}
