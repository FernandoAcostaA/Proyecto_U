<?php

namespace App\Http\Requests\Api\V1;

use App\Models\Cita;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

class AgendaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'fecha' => ['nullable', 'date_format:Y-m-d'],
            'desde' => ['nullable', 'date_format:Y-m-d', 'before_or_equal:hasta'],
            'hasta' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:desde'],
            'empleado_id' => ['nullable', 'integer', 'exists:empleados,id'],
            'estado' => ['nullable', Rule::in(Cita::estados())],
        ];
    }

    /**
     * Resuelve el rango de la agenda. Sin parametros muestra el dia actual.
     *
     * @return array{0:Carbon, 1:Carbon}
     */
    public function rango(): array
    {
        if ($this->filled('fecha')) {
            $fecha = Carbon::parse($this->input('fecha'));

            return [$fecha->copy()->startOfDay(), $fecha->copy()->endOfDay()];
        }

        $hasta = $this->filled('hasta')
            ? Carbon::parse($this->input('hasta'))->endOfDay()
            : ($this->filled('desde')
                ? Carbon::parse($this->input('desde'))->endOfDay()
                : Carbon::today()->endOfDay());

        $desde = $this->filled('desde')
            ? Carbon::parse($this->input('desde'))->startOfDay()
            : ($this->filled('hasta')
                ? Carbon::parse($this->input('hasta'))->startOfDay()
                : Carbon::today()->startOfDay());

        return [$desde, $hasta];
    }

    public function empleadoId(): ?int
    {
        return $this->integer('empleado_id') ?: null;
    }

    public function estado(): ?string
    {
        $estado = $this->input('estado');

        return is_string($estado) && $estado !== '' ? $estado : null;
    }
}
