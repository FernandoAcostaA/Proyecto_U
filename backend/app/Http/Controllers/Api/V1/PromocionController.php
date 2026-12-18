<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\StorePromocionRequest;
use App\Http\Resources\V1\PromocionResource;
use App\Models\Promocion;
use Illuminate\Http\JsonResponse;

/**
 * Dias de oferta / promociones gestionados por el administrador.
 */
class PromocionController extends Controller
{
    public function index(): JsonResponse
    {
        $promociones = Promocion::with('servicio')
            ->orderByDesc('fecha_inicio')
            ->orderByDesc('id')
            ->paginate();

        return PromocionResource::collection($promociones)->response();
    }

    public function store(StorePromocionRequest $request): JsonResponse
    {
        $promocion = Promocion::create($request->validated());

        return (new PromocionResource($promocion->load('servicio')))->response()->setStatusCode(201);
    }

    public function update(StorePromocionRequest $request, Promocion $promocion): JsonResponse
    {
        $promocion->update($request->validated());

        return (new PromocionResource($promocion->fresh('servicio')))->response();
    }

    public function destroy(Promocion $promocion): JsonResponse
    {
        $promocion->delete();

        return response()->json(['message' => 'Promoción eliminada.']);
    }
}
