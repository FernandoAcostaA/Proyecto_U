<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\AgendaRequest;
use App\Http\Requests\Api\V1\EstadoCitaRequest;
use App\Http\Requests\Api\V1\ReprogramarCitaRequest;
use App\Http\Requests\Api\V1\StoreCitaRequest;
use App\Http\Resources\V1\CitaResource;
use App\Models\Cita;
use App\Services\Citas\CitaService;
use Illuminate\Http\JsonResponse;

class CitaController extends Controller
{
    public function __construct(protected CitaService $service) {}

    public function index(): JsonResponse
    {
        $citas = Cita::with(['cliente', 'empleado', 'servicio', 'tipoCorte', 'calificacion'])
            ->latest()
            ->paginate();

        return CitaResource::collection($citas)->response();
    }

    /**
     * Agenda diaria o semanal, opcionalmente filtrada por barbero.
     */
    public function agenda(AgendaRequest $request): JsonResponse
    {
        [$desde, $hasta] = $request->rango();

        $citas = Cita::with(['cliente', 'empleado', 'servicio', 'tipoCorte', 'calificacion'])
            ->whereBetween('fecha_hora_inicio', [$desde, $hasta])
            ->when($request->empleadoId(), fn ($query, $empleadoId) => $query->where('empleado_id', $empleadoId))
            ->when($request->estado(), fn ($query, $estado) => $query->where('estado', $estado))
            ->orderBy('fecha_hora_inicio')
            ->orderBy('id')
            ->get();

        $dias = $citas
            ->groupBy(fn (Cita $cita) => $cita->fecha_hora_inicio->toDateString())
            ->map(fn ($grupo, $fecha) => [
                'fecha' => $fecha,
                'total' => $grupo->count(),
                'citas' => CitaResource::collection($grupo)->resolve(),
            ])
            ->values();

        $porEmpleado = $citas
            ->groupBy('empleado_id')
            ->map(function ($grupo) {
                $empleado = $grupo->first()->empleado;

                return [
                    'empleado' => [
                        'id' => $empleado?->id,
                        'nombre' => $empleado?->nombre,
                    ],
                    'total' => $grupo->count(),
                ];
            })
            ->values();

        return response()->json([
            'desde' => $desde->toDateString(),
            'hasta' => $hasta->toDateString(),
            'empleado_id' => $request->empleadoId(),
            'total' => $citas->count(),
            'dias' => $dias,
            'por_empleado' => $porEmpleado,
        ]);
    }

    /**
     * Creacion de cita con validacion de capacitacion, horario y solapamiento.
     */
    public function store(StoreCitaRequest $request): JsonResponse
    {
        $cita = $this->service->crear($request->validated());

        return (new CitaResource($cita))->response()->setStatusCode(201);
    }

    public function show(Cita $cita): JsonResponse
    {
        return (new CitaResource(
            $cita->load(['cliente', 'empleado', 'servicio', 'tipoCorte', 'comision', 'pago', 'calificacion'])
        ))->response();
    }

    public function cambiarEstado(EstadoCitaRequest $request, Cita $cita): JsonResponse
    {
        $cita = $this->service->cambiarEstado($cita, $request->input('estado'));

        return (new CitaResource($cita))->response();
    }

    public function reprogramar(ReprogramarCitaRequest $request, Cita $cita): JsonResponse
    {
        $cita = $this->service->reprogramar($cita, $request->validated());

        return (new CitaResource($cita))->response();
    }

    /**
     * Marca la cita como completada: comision + descuento de stock.
     */
    public function completar(Cita $cita): JsonResponse
    {
        $cita = $this->service->completar($cita);

        return (new CitaResource($cita))->response();
    }

    public function destroy(Cita $cita): JsonResponse
    {
        $cita->delete();

        return response()->json(['message' => 'Cita eliminada.']);
    }
}
