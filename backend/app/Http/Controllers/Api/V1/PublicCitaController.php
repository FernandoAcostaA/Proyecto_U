<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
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
            'data' => new CitaPublicaResource($result['cita']),
            'verificacion' => [
                'token' => $result['token'],
                'url' => $result['url'],
                'expira_en' => $result['expira_en']->toIso8601String(),
            ],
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

            return $this->redirigirConfirmacion('ya_confirmada');
        } catch (HttpExceptionInterface $e) {
            if ($request->expectsJson()) {
                throw $e;
            }

            $estado = $e->getStatusCode() === 410 ? 'expirada' : 'invalida';

            return $this->redirigirConfirmacion($estado);
        }

        if (! $request->expectsJson()) {
            return $this->redirigirConfirmacion('confirmada');
        }

        return response()->json([
            'message' => 'Reserva confirmada correctamente.',
            'data' => new CitaPublicaResource($cita),
        ]);
    }

    protected function redirigirConfirmacion(string $estado): RedirectResponse
    {
        $url = rtrim((string) config('blackhound.frontend_url'), '/').'/reserva/confirmada';

        return redirect()->away($url.'?'.http_build_query([
            'estado' => $estado,
            'publico' => 1,
        ]));
    }
}
