<?php

namespace App\Services\Promociones;

use App\Models\Promocion;
use App\Models\Servicio;
use Illuminate\Support\Carbon;

/**
 * Aplica las promociones (dias de oferta) al precio de un servicio.
 */
class PromocionService
{
    /**
     * Promocion vigente para la fecha y servicio indicados.
     * Prefiere la promocion especifica del servicio sobre la general.
     */
    public function aplicable(Servicio $servicio, Carbon|string $fecha): ?Promocion
    {
        $dia = $fecha instanceof Carbon ? $fecha->toDateString() : Carbon::parse($fecha)->toDateString();

        return Promocion::query()
            ->where('activo', true)
            ->where('fecha_inicio', '<=', $dia)
            ->where('fecha_fin', '>=', $dia)
            ->where(function ($query) use ($servicio) {
                $query->whereNull('servicio_id')
                    ->orWhere('servicio_id', $servicio->id);
            })
            ->orderByRaw('servicio_id IS NULL ASC')
            ->orderByDesc('porcentaje_descuento')
            ->first();
    }

    /**
     * Precio final del servicio para la fecha, aplicando el descuento
     * de la promocion vigente (si existe).
     */
    public function precioFinal(Servicio $servicio, Carbon|string $fecha): float
    {
        $precio = round((float) $servicio->precio, 2);

        $promocion = $this->aplicable($servicio, $fecha);

        if (! $promocion) {
            return $precio;
        }

        $descuento = min(100, max(0, (float) $promocion->porcentaje_descuento));

        return round($precio * (1 - $descuento / 100), 2);
    }
}
