<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\EstadoPagoRequest;
use App\Http\Requests\Api\V1\StorePagoRequest;
use App\Http\Resources\V1\CitaResource;
use App\Http\Resources\V1\PagoResource;
use App\Models\Cita;
use App\Models\Pago;
use App\Services\Pagos\PagoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PagoController extends Controller
{
    public function __construct(protected PagoService $service) {}

    public function index(Request $request): JsonResponse
    {
        $query = Pago::with(['cita.cliente', 'cita.empleado', 'cita.servicio'])->latest();

        if ($request->filled('fecha')) {
            $query->whereDate('pagado_en', $request->input('fecha'));
        }

        if ($request->filled('estado')) {
            $query->where('estado', $request->input('estado'));
        }

        return PagoResource::collection($query->paginate())->response();
    }

    /**
     * Citas completadas que aún no tienen un pago registrado.
     */
    public function citasPorCobrar(): JsonResponse
    {
        $citas = Cita::with(['cliente', 'empleado', 'servicio'])
            ->where('estado', Cita::ESTADO_COMPLETADA)
            ->whereDoesntHave('pago')
            ->orderByDesc('fecha_hora_inicio')
            ->get();

        return CitaResource::collection($citas)->response();
    }

    /**
     * Registro manual del pago de una cita completada.
     */
    public function store(StorePagoRequest $request): JsonResponse
    {
        $pago = $this->service->registrar($request->validated());

        return (new PagoResource($pago->load(['cita.cliente', 'cita.empleado', 'cita.servicio'])))->response()->setStatusCode(201);
    }

    public function show(Pago $pago): JsonResponse
    {
        return (new PagoResource($pago->load(['cita.cliente', 'cita.empleado', 'cita.servicio'])))->response();
    }

    /**
     * Cambia el estado del pago (p. ej. marcar pagado o reembolsado).
     */
    public function cambiarEstado(EstadoPagoRequest $request, Pago $pago): JsonResponse
    {
        $pago = $this->service->cambiarEstado(
            $pago,
            $request->input('estado'),
            $request->input('metodo')
        );

        return (new PagoResource($pago->load(['cita.cliente', 'cita.empleado', 'cita.servicio'])))->response();
    }
}
