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
use Illuminate\Http\Request;

class CitaController extends Controller
{
    public function __construct(protected CitaService $service) {}

    public function index(Request $request): JsonResponse
    {
        $empleadoId = $this->empleadoFiltro($request);

        $citas = Cita::with(['cliente', 'empleado', 'servicio', 'tipoCorte', 'calificacion'])
            ->when($empleadoId, fn ($query, $id) => $query->where('empleado_id', $id))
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
        $empleadoId = $this->empleadoFiltro($request, $request->empleadoId());

        $citas = Cita::with(['cliente', 'empleado', 'servicio', 'tipoCorte', 'calificacion'])
            ->whereBetween('fecha_hora_inicio', [$desde, $hasta])
            ->when($empleadoId, fn ($query, $id) => $query->where('empleado_id', $id))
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
            'empleado_id' => $empleadoId,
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
        $data = $request->validated();

        abort_unless(
            $request->user()?->isAdmin() || $request->user()?->isTrabajador(),
            403,
            'No tienes permiso para crear citas.',
        );

        if ($request->user()->isTrabajador()) {
            abort_unless(
                (int) $data['empleado_id'] === $this->empleadoFiltro($request),
                403,
                'Solo puedes crear citas para ti mismo.',
            );
        }

        $cita = $this->service->crear($data);

        return response()->json([
            'data' => new CitaResource($cita),
            'aviso_cancelacion' => $this->avisoCancelacion(),
        ], 201);
    }

    public function show(Request $request, Cita $cita): JsonResponse
    {
        $this->autorizarCita($request, $cita);

        return (new CitaResource(
            $cita->load(['cliente', 'empleado', 'servicio', 'tipoCorte', 'comision', 'pago', 'calificacion'])
        ))->response();
    }

    public function cambiarEstado(EstadoCitaRequest $request, Cita $cita): JsonResponse
    {
        $this->autorizarCita($request, $cita);

        $cita = $this->service->cambiarEstado($cita, $request->input('estado'));

        return (new CitaResource($cita))->response();
    }

    public function reprogramar(ReprogramarCitaRequest $request, Cita $cita): JsonResponse
    {
        $this->autorizarCita($request, $cita);

        if ($request->user()?->isTrabajador()
            && $request->filled('empleado_id')
            && (int) $request->input('empleado_id') !== $this->empleadoFiltro($request)) {
            abort(403, 'No puedes asignar la cita a otro barbero.');
        }

        $cita = $this->service->reprogramar($cita, $request->validated());

        return (new CitaResource($cita))->response();
    }

    /**
     * Marca la cita como completada: comision + descuento de stock.
     */
    public function completar(Request $request, Cita $cita): JsonResponse
    {
        $this->autorizarCita($request, $cita);

        $cita = $this->service->completar($cita);

        return (new CitaResource($cita))->response();
    }

    public function destroy(Request $request, Cita $cita): JsonResponse
    {
        $this->autorizarCita($request, $cita);

        $cita->delete();

        return response()->json(['message' => 'Cita eliminada.']);
    }

    protected function empleadoFiltro(Request $request, ?int $solicitado = null): ?int
    {
        if (! $request->user()?->isTrabajador()) {
            return $solicitado;
        }

        $empleadoId = $request->user()->empleado?->id;

        abort_unless($empleadoId, 403, 'Tu cuenta no tiene un perfil de barbero asociado.');

        return $empleadoId;
    }

    protected function autorizarCita(Request $request, Cita $cita): void
    {
        if (! $request->user()?->isTrabajador()) {
            return;
        }

        abort_unless(
            (int) $cita->empleado_id === $this->empleadoFiltro($request),
            403,
            'No puedes acceder a citas de otro barbero.',
        );
    }
}
