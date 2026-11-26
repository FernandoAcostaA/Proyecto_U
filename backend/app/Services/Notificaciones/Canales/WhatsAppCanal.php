<?php

namespace App\Services\Notificaciones\Canales;

use App\Models\Recordatorio;
use App\Support\TelefonoBolivia;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use RuntimeException;

class WhatsAppCanal implements CanalNotificacion
{
    public function enviar(
        Recordatorio $notificacion,
        string $destino,
        string $asunto,
        string $mensaje,
    ): ResultadoEnvio {
        $driver = (string) config('blackhound.whatsapp.driver', 'log');

        if ($driver === 'cloud') {
            $token = trim((string) config('blackhound.whatsapp.token'));

            if ($token === '') {
                throw new RuntimeException('No se configuro WHATSAPP_TOKEN.');
            }

            $endpoint = trim((string) config('blackhound.whatsapp.endpoint'));
            $version = trim((string) config('blackhound.whatsapp.api_version', 'v23.0'), '/');
            $phoneNumberId = trim((string) config('blackhound.whatsapp.phone_number_id'));

            if ($endpoint === '') {
                if ($phoneNumberId === '') {
                    throw new RuntimeException('No se configuro WHATSAPP_PHONE_NUMBER_ID.');
                }

                $endpoint = "https://graph.facebook.com/{$version}/{$phoneNumberId}/messages";
            }

            $destinoNormalizado = TelefonoBolivia::whatsapp($destino);

            if (! $destinoNormalizado) {
                throw new RuntimeException('El telefono de destino no es un celular boliviano valido.');
            }

            $payload = [
                'messaging_product' => 'whatsapp',
                'recipient_type' => 'individual',
                'to' => $destinoNormalizado,
                'type' => 'text',
                'text' => [
                    'preview_url' => false,
                    'body' => $mensaje,
                ],
            ];

            $plantilla = trim((string) config('blackhound.whatsapp.templates.confirmacion'));

            if ($notificacion->tipo === Recordatorio::TIPO_CONFIRMACION && $plantilla !== '') {
                $payload = $this->payloadPlantillaConfirmacion($notificacion, $destinoNormalizado, $plantilla);
            }

            $response = Http::withToken($token)
                ->acceptJson()
                ->post($endpoint, $payload)
                ->throw();

            return new ResultadoEnvio(
                proveedor: 'whatsapp_business',
                idExterno: $response->json('messages.0.id'),
                costo: (float) config('blackhound.notificacion_costos.whatsapp', 0.05),
            );
        }

        if ($driver === 'http') {
            $endpoint = (string) config('blackhound.whatsapp.endpoint');

            if ($endpoint === '') {
                throw new RuntimeException('No se configuro WHATSAPP_ENDPOINT.');
            }

            $destinoNormalizado = TelefonoBolivia::whatsapp($destino) ?? $destino;

            $response = Http::withToken((string) config('blackhound.whatsapp.token'))
                ->acceptJson()
                ->post($endpoint, [
                    'from' => config('blackhound.whatsapp.from'),
                    'to' => $destinoNormalizado,
                    'text' => $mensaje,
                ])
                ->throw();

            return new ResultadoEnvio(
                proveedor: 'whatsapp_cloud',
                idExterno: $response->json('messages.0.id'),
                costo: (float) config('blackhound.notificacion_costos.whatsapp', 0.05),
            );
        }

        Log::info('[WhatsApp simulado] Notificacion enviada', [
            'recordatorio_id' => $notificacion->id,
            'tipo' => $notificacion->tipo,
            'destino' => $destino,
            'asunto' => $asunto,
            'mensaje' => $mensaje,
        ]);

        return new ResultadoEnvio(
            proveedor: 'simulado',
            idExterno: 'sim-'.Str::uuid(),
            costo: (float) config('blackhound.notificacion_costos.whatsapp', 0.05),
        );
    }

    protected function payloadPlantillaConfirmacion(
        Recordatorio $notificacion,
        string $destino,
        string $plantilla,
    ): array {
        $cita = $notificacion->cita;
        $total = 'Bs '.number_format((float) ($cita?->servicio?->precio ?? 0), 2, '.', ',');

        $parametros = collect([
            $cita?->cliente?->nombre ?? 'cliente',
            $cita?->servicio?->nombre ?? 'servicio',
            $cita?->empleado?->nombre ?? 'barbero',
            $cita?->fecha_hora_inicio?->format('d/m/Y H:i') ?? '',
            $total,
        ])->map(fn (string $texto) => ['type' => 'text', 'text' => $texto])->all();

        return [
            'messaging_product' => 'whatsapp',
            'recipient_type' => 'individual',
            'to' => $destino,
            'type' => 'template',
            'template' => [
                'name' => $plantilla,
                'language' => ['code' => (string) config('blackhound.whatsapp.templates.idioma', 'es')],
                'components' => [[
                    'type' => 'body',
                    'parameters' => $parametros,
                ]],
            ],
        ];
    }
}
