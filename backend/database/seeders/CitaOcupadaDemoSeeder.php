<?php

namespace Database\Seeders;

use App\Models\Cita;
use App\Models\Cliente;
use App\Models\Empleado;
use App\Models\Servicio;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class CitaOcupadaDemoSeeder extends Seeder
{
    public function run(): void
    {
        $empleado = Empleado::where('nombre', 'Marco Diaz')->first();
        $servicio = Servicio::where('nombre', 'Corte + barba')->first();

        if (! $empleado || ! $servicio) {
            return;
        }

        $cliente = Cliente::firstOrCreate(
            ['email' => 'prueba.ocupado@blackhound.test'],
            [
                'nombre' => 'Cliente Prueba Ocupado',
                'telefono' => '70019999',
                'consentimiento_aceptado' => true,
                'consentimiento_en' => now(),
                'consentimiento_version' => Cliente::CONSENTIMIENTO_VERSION,
            ],
        );

        $fecha = Carbon::tomorrow();

        while ($fecha->isSunday()) {
            $fecha->addDay();
        }

        $inicio = $fecha->copy()->setTime(10, 0);
        $fin = $inicio->copy()->addMinutes((int) $servicio->duracion_min);

        Cita::firstOrCreate(
            [
                'empleado_id' => $empleado->id,
                'fecha_hora_inicio' => $inicio,
            ],
            [
                'cliente_id' => $cliente->id,
                'servicio_id' => $servicio->id,
                'fecha_hora_fin' => $fin,
                'estado' => Cita::ESTADO_CONFIRMADA,
            ],
        );
    }
}
