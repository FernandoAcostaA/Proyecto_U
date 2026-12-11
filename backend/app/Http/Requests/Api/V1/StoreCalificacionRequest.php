<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;

class StoreCalificacionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'cita_id' => ['required', 'integer', 'exists:citas,id'],
            'estrellas' => ['required', 'integer', 'between:1,5'],
            'estrellas_barbero' => ['required', 'integer', 'between:1,5'],
            'estrellas_atencion' => ['required', 'integer', 'between:1,5'],
            'comentario' => ['nullable', 'string', 'max:500'],
        ];
    }
}
