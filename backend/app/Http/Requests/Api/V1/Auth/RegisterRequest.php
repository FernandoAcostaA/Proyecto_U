<?php

namespace App\Http\Requests\Api\V1\Auth;

use App\Support\TelefonoBolivia;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class RegisterRequest extends FormRequest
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
                'email' => Str::lower(trim((string) $this->input('email'))),
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'nombre' => ['required', 'string', 'max:255'],
            'telefono' => ['required', 'string', 'regex:/^[67]\d{7}$/'],
            'email' => ['required', 'email', 'max:255', 'unique:usuarios,email'],
            'password' => ['required', 'confirmed', Password::min(8)],
            'consentimiento' => ['required', 'accepted'],
            'website' => ['prohibited'],
        ];
    }

    public function messages(): array
    {
        return [
            'telefono.regex' => 'Ingresa un celular de Bolivia de 8 digitos (ej. 78138207).',
        ];
    }
}
