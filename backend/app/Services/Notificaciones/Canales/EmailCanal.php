<?php

namespace App\Services\Notificaciones\Canales;

use App\Models\Recordatorio;
use Illuminate\Support\Facades\Mail;

class EmailCanal implements CanalNotificacion
{
    public function enviar(
        Recordatorio $notificacion,
        string $destino,
        string $asunto,
        string $mensaje,
    ): ResultadoEnvio {
        $notificacion->loadMissing('cita.cliente', 'cita.empleado', 'cita.servicio');

        $confirmarUrl = null;
        $cancelarUrl = null;
        $verificacionUrl = null;

        if (
            $notificacion->tipo === Recordatorio::TIPO_VERIFICACION
            && isset($notificacion->metadata['url_verificacion'])
        ) {
            $verificacionUrl = (string) $notificacion->metadata['url_verificacion'];
        }

        if (
            $notificacion->tipo === Recordatorio::TIPO_RECORDATORIO
            && $notificacion->respuesta_token
        ) {
            $confirmarUrl = route('publico.citas.notificacion.responder', [
                'token' => $notificacion->respuesta_token,
                'accion' => Recordatorio::RESPUESTA_CONFIRMAR,
            ]);

            $cancelarUrl = route('publico.citas.notificacion.responder', [
                'token' => $notificacion->respuesta_token,
                'accion' => Recordatorio::RESPUESTA_CANCELAR,
            ]);

            $mensaje = trim((string) preg_replace(
                '/\s*Confirma aqui:\s*\S+\s*Cancela aqui:\s*\S+\s*$/u',
                '',
                $mensaje,
            ));
        }

        Mail::send('emails.notificacion', [
            'asunto' => $asunto,
            'mensaje' => $mensaje,
            'notificacion' => $notificacion,
            'cita' => $notificacion->cita,
            'esRecordatorio' => $notificacion->tipo === Recordatorio::TIPO_RECORDATORIO,
            'esVerificacion' => $notificacion->tipo === Recordatorio::TIPO_VERIFICACION,
            'verificacionUrl' => $verificacionUrl,
            'verificacionExpiraMinutos' => (int) config('blackhound.reserva_verificacion_minutos', 30),
            'confirmarUrl' => $confirmarUrl,
            'cancelarUrl' => $cancelarUrl,
        ], function ($mail) use ($destino, $asunto) {
            $mail->to($destino)->subject($asunto);
        });

        return new ResultadoEnvio(
            proveedor: (string) config('mail.default', 'mail'),
            costo: (float) config('blackhound.notificacion_costos.email', 0),
        );
    }
}
