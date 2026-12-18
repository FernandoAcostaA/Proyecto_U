<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

class Promocion extends Model
{
    protected $table = 'promociones';

    protected $fillable = [
        'nombre',
        'servicio_id',
        'fecha_inicio',
        'fecha_fin',
        'porcentaje_descuento',
        'activo',
    ];

    protected function casts(): array
    {
        return [
            'fecha_inicio' => 'date:Y-m-d',
            'fecha_fin' => 'date:Y-m-d',
            'porcentaje_descuento' => 'decimal:2',
            'activo' => 'boolean',
        ];
    }

    public function servicio(): BelongsTo
    {
        return $this->belongsTo(Servicio::class);
    }

    /**
     * Indica si la promocion aplica para la fecha y servicio dados.
     * Una promocion sin servicio aplica a todos los servicios.
     */
    public function cubre(Carbon|string $fecha, ?int $servicioId = null): bool
    {
        if (! $this->activo) {
            return false;
        }

        $dia = $fecha instanceof Carbon ? $fecha->toDateString() : Carbon::parse($fecha)->toDateString();

        if ($dia < $this->fecha_inicio->toDateString() || $dia > $this->fecha_fin->toDateString()) {
            return false;
        }

        return $this->servicio_id === null || $this->servicio_id === $servicioId;
    }
}
