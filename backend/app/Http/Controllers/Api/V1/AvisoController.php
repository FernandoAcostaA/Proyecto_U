<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;

class AvisoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $usuario = $request->user();

        $avisos = $usuario->notifications()
            ->latest()
            ->limit(20)
            ->get()
            ->map(fn (DatabaseNotification $notificacion) => $this->formatear($notificacion))
            ->values();

        return response()->json([
            'data' => $avisos,
            'no_leidos' => $usuario->unreadNotifications()->count(),
        ]);
    }

    public function noLeidos(Request $request): JsonResponse
    {
        return response()->json([
            'no_leidos' => $request->user()->unreadNotifications()->count(),
        ]);
    }

    public function marcarLeida(Request $request, string $aviso): JsonResponse
    {
        $notificacion = $request->user()
            ->notifications()
            ->whereKey($aviso)
            ->firstOrFail();

        $notificacion->markAsRead();

        return response()->json([
            'message' => 'Aviso marcado como leido.',
            'no_leidos' => $request->user()->unreadNotifications()->count(),
        ]);
    }

    public function marcarTodasLeidas(Request $request): JsonResponse
    {
        $request->user()->unreadNotifications->markAsRead();

        return response()->json([
            'message' => 'Todos los avisos fueron marcados como leidos.',
            'no_leidos' => 0,
        ]);
    }

    protected function formatear(DatabaseNotification $notificacion): array
    {
        $data = $notificacion->data;

        return [
            'id' => $notificacion->id,
            'tipo' => $data['tipo'] ?? 'aviso',
            'titulo' => $data['titulo'] ?? 'Aviso',
            'mensaje' => $data['mensaje'] ?? '',
            'cita_id' => $data['cita_id'] ?? null,
            'cliente' => $data['cliente'] ?? null,
            'servicio' => $data['servicio'] ?? null,
            'empleado' => $data['empleado'] ?? null,
            'fecha_hora_inicio' => $data['fecha_hora_inicio'] ?? null,
            'origen' => $data['origen'] ?? null,
            'leida' => $notificacion->read_at !== null,
            'leida_en' => $notificacion->read_at?->toIso8601String(),
            'creada_en' => $notificacion->created_at?->toIso8601String(),
        ];
    }
}
