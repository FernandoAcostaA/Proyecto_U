<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Configuracion;
use App\Models\Servicio;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Ajustes globales de la barberia (comisiones 85/15).
 */
class AjusteController extends Controller
{
    public const CLAVE_COMISION_BARBERO = 'comision_barbero_porcentaje';

    public function index(): JsonResponse
    {
        return response()->json([
            'data' => $this->comisiones(),
        ]);
    }

    /**
     * Actualiza el porcentaje global de comision del barbero.
     * Los servicios que usaban el porcentaje global anterior pasan
     * a usar el nuevo; los servicios con porcentaje propio no cambian.
     */
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'comision_barbero_porcentaje' => ['required', 'numeric', 'min:0', 'max:100'],
        ]);

        $nuevo = round((float) $data['comision_barbero_porcentaje'], 2);
        $anterior = $this->comisionBarberoGlobal();

        Configuracion::establecer(self::CLAVE_COMISION_BARBERO, (string) $nuevo);

        Servicio::query()
            ->where('porcentaje_comision', $anterior)
            ->update(['porcentaje_comision' => $nuevo]);

        return response()->json([
            'message' => 'Comisiones actualizadas.',
            'data' => $this->comisiones(),
        ]);
    }

    protected function comisiones(): array
    {
        $barbero = $this->comisionBarberoGlobal();

        return [
            'comision_barbero_porcentaje' => $barbero,
            'comision_barberia_porcentaje' => round(100 - $barbero, 2),
        ];
    }

    protected function comisionBarberoGlobal(): float
    {
        $valor = Configuracion::obtener(
            self::CLAVE_COMISION_BARBERO,
            (string) config('blackhound.comision_barbero_porcentaje', 85),
        );

        return min(100, max(0, round((float) $valor, 2)));
    }
}
