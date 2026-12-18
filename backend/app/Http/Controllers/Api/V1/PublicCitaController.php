<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\StoreCuentaReservaRequest;
use App\Http\Requests\Api\V1\StoreReservaPublicaRequest;
use App\Http\Resources\V1\CitaPublicaResource;
use App\Services\Reservas\ReservaPublicaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

class PublicCitaController extends Controller
{
    public function __construct(protected ReservaPublicaService $service) {}

    public function store(StoreReservaPublicaRequest $request): JsonResponse
    {
        $result = $this->service->crear($request->validated());

        return response()->json([
            'message' => 'Reserva creada. Confirma tu correo o WhatsApp para completarla.',
            'aviso_cancelacion' => $this->avisoCancelacion(),
            'data' => new CitaPublicaResource($result['cita']),
        ], 201);
    }

    public function confirmar(Request $request, string $token): JsonResponse|RedirectResponse
    {
        try {
            $cita = $this->service->confirmar($token);
        } catch (ValidationException $e) {
            if ($request->expectsJson()) {
                throw $e;
            }

            $cita = $this->service->buscarPorTokenVerificacion($token);

            return $this->redirigirConfirmacion('ya_confirmada', $cita?->cuenta_token);
        } catch (HttpExceptionInterface $e) {
            if ($request->expectsJson()) {
                throw $e;
            }

            $estado = $e->getStatusCode() === 410 ? 'expirada' : 'invalida';

            return $this->redirigirConfirmacion($estado);
        }

        if (! $request->expectsJson()) {
            return $this->redirigirConfirmacion('confirmada', $cita->cuenta_token);
        }

        return response()->json([
            'message' => 'Reserva confirmada correctamente.',
            'data' => new CitaPublicaResource($cita),
        ]);
    }

    public function cuenta(string $token): JsonResponse
    {
        return response()->json([
            'data' => $this->service->infoCuenta($token),
        ]);
    }

    public function crearCuenta(StoreCuentaReservaRequest $request, string $token): JsonResponse
    {
        $usuario = $this->service->crearCuenta($token, $request->validated());

        return response()->json([
            'message' => 'Cuenta creada correctamente.',
            'data' => [
                'email' => $usuario->email,
            ],
        ], 201);
    }

    protected function redirigirConfirmacion(string $estado, ?string $cuentaToken = null): RedirectResponse
    {
        $url = rtrim((string) config('blackhound.frontend_url'), '/').'/reserva/confirmada';
        $parametros = [
            'estado' => $estado,
            'publico' => 1,
        ];

        if ($cuentaToken) {
            $parametros['cuenta_token'] = $cuentaToken;
        }

        return redirect()->away($url.'?'.http_build_query($parametros));
    }
}
