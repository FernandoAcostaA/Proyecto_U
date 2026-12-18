<?php

namespace App\Http\Controllers;

abstract class Controller
{
    /**
     * Aviso que se incluye al agendar una cita sobre la politica de cancelacion.
     */
    protected function avisoCancelacion(): string
    {
        $horas = (int) config('blackhound.cancelacion_horas_minimas', 2);

        return "Para agendar la cita, ten en cuenta que la cita no puede ser cancelada con menos de {$horas} horas de anticipacion.";
    }
}
