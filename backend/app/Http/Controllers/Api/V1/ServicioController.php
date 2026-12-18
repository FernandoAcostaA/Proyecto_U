<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\StoreServicioRequest;
use App\Http\Resources\V1\ServicioResource;
use App\Models\Configuracion;
use App\Models\Servicio;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ServicioController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $servicios = Servicio::with('empleados')
            ->withAvg('calificaciones', 'estrellas')
            ->withCount('calificaciones')
            ->latest()
            ->paginate(min(100, max(1, $request->integer('per_page', 15))));

        return ServicioResource::collection($servicios)->response();
    }

    public function store(StoreServicioRequest $request): JsonResponse
    {
        $data = $request->safe()->except(['empleados', 'imagen']);

        if (! isset($data['porcentaje_comision']) || $data['porcentaje_comision'] === null) {
            $data['porcentaje_comision'] = $this->comisionGlobal();
        }

        if ($request->hasFile('imagen')) {
            $data['imagen'] = $request->file('imagen')->store('servicios', 'public');
        }

        $servicio = Servicio::create($data);

        if ($request->has('empleados')) {
            $servicio->empleados()->sync($request->input('empleados'));
        }

        return (new ServicioResource($this->cargar($servicio)))->response()->setStatusCode(201);
    }

    public function show(Servicio $servicio): JsonResponse
    {
        return (new ServicioResource($this->cargar($servicio)))->response();
    }

    public function update(StoreServicioRequest $request, Servicio $servicio): JsonResponse
    {
        $data = $request->safe()->except(['empleados', 'imagen']);

        if ($request->hasFile('imagen')) {
            if ($servicio->imagen) {
                Storage::disk('public')->delete($servicio->imagen);
            }

            $data['imagen'] = $request->file('imagen')->store('servicios', 'public');
        }

        $servicio->update($data);

        if ($request->has('empleados')) {
            $servicio->empleados()->sync($request->input('empleados'));
        }

        return (new ServicioResource($this->cargar($servicio)))->response();
    }

    public function destroy(Servicio $servicio): JsonResponse
    {
        if ($servicio->imagen) {
            Storage::disk('public')->delete($servicio->imagen);
        }

        $servicio->delete();

        return response()->json(['message' => 'Servicio eliminado.']);
    }

    /**
     * Define qué empleados están capacitados para dar este servicio.
     */
    public function syncEmpleados(Request $request, Servicio $servicio): JsonResponse
    {
        $request->validate([
            'empleados' => ['present', 'array'],
            'empleados.*' => ['integer', 'exists:empleados,id'],
        ]);

        $servicio->empleados()->sync($request->input('empleados'));

        return (new ServicioResource($this->cargar($servicio)))->response();
    }

    protected function comisionGlobal(): float
    {
        return (float) Configuracion::obtener(
            AjusteController::CLAVE_COMISION_BARBERO,
            (string) config('blackhound.comision_barbero_porcentaje', 85),
        );
    }

    protected function cargar(Servicio $servicio): Servicio
    {
        return $servicio->load('empleados')
            ->loadAvg('calificaciones', 'estrellas')
            ->loadCount('calificaciones');
    }
}
