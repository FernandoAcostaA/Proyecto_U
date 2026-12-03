<?php

namespace App\Http\Requests\Api\V1;

use App\Models\Cliente;
use App\Models\Empleado;
use App\Models\Rol;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class StoreUsuarioRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $usuario = $this->route('usuario');
        $required = $this->isMethod('patch') || $this->isMethod('put') ? 'sometimes' : 'required';

        return [
            'email' => [
                $required,
                'email',
                'max:255',
                Rule::unique('usuarios', 'email')->ignore($usuario?->id),
            ],
            'password' => [
                $usuario ? 'nullable' : 'required',
                'string',
                Password::min(8),
                'confirmed',
            ],
            'rol_id' => [
                $required,
                'integer',
                Rule::exists('roles', 'id'),
            ],
            'empleado_id' => [
                'nullable',
                'integer',
                Rule::exists('empleados', 'id'),
            ],
            'cliente_id' => [
                'nullable',
                'integer',
                Rule::exists('clientes', 'id'),
            ],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $usuario = $this->route('usuario');
            $rolId = $this->input('rol_id', $usuario?->rol_id);
            $rol = $rolId ? Rol::find($rolId) : null;

            if ($this->user()?->is($usuario) && $usuario && $rol && (int) $rol->id !== (int) $usuario->rol_id) {
                $validator->errors()->add('rol_id', 'No puedes cambiar tu propio rol.');
            }

            if (! $rol) {
                return;
            }

            $validarVinculo = ! $usuario
                || $this->has('rol_id')
                || $this->hasAny(['empleado_id', 'cliente_id']);

            if ($validarVinculo && $rol->nombre === Rol::TRABAJADOR) {
                if (! $this->filled('empleado_id')) {
                    $validator->errors()->add('empleado_id', 'Selecciona el barbero que usara esta cuenta.');
                }
            } elseif ($validarVinculo && $rol->nombre === Rol::CLIENTE) {
                if (! $this->filled('cliente_id')) {
                    $validator->errors()->add('cliente_id', 'Selecciona el cliente que usara esta cuenta.');
                }
            }

            $empleadoId = $this->input('empleado_id');

            if ($empleadoId) {
                $empleado = Empleado::find($empleadoId);

                if ($empleado?->usuario_id && (! $usuario || (int) $empleado->usuario_id !== (int) $usuario->id)) {
                    $validator->errors()->add('empleado_id', 'Ese barbero ya tiene una cuenta vinculada.');
                }
            }

            $clienteId = $this->input('cliente_id');

            if ($clienteId) {
                $cliente = Cliente::find($clienteId);

                if ($cliente?->usuario_id && (! $usuario || (int) $cliente->usuario_id !== (int) $usuario->id)) {
                    $validator->errors()->add('cliente_id', 'Ese cliente ya tiene una cuenta vinculada.');
                }
            }
        });
    }
}
