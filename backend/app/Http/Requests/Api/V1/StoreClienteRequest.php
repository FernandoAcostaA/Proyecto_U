<?php

namespace App\Http\Requests\Api\V1;

use App\Support\TelefonoBolivia;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreClienteRequest extends FormRequest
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
        $ignorar = $this->route('cliente');

        return [
            'nombre' => [$required, 'string', 'max:255'],
            'telefono' => [
                'nullable',
                'string',
                'regex:/^[67]\d{7}$/',
                Rule::unique('clientes', 'telefono')->ignore($ignorar),
            ],
            'email' => [
                'nullable',
                'email',
                'max:255',
                Rule::unique('clientes', 'email')->ignore($ignorar),
            ],
            'consentimiento' => $this->isMethod('post')
                ? ['required', 'accepted']
                : ['sometimes', 'accepted'],
        ];
    }

    public function messages(): array
    {
        return [
            'telefono.regex' => 'Ingresa un celular de Bolivia de 8 digitos (ej. 78138207).',
        ];
    }
}
