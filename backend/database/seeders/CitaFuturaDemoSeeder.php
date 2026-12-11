<?php

namespace Database\Seeders;

use App\Models\Cita;
use App\Models\Cliente;
use App\Models\Empleado;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

/**
 * Citas futuras de demostracion para probar confirmar, reprogramar y
 * cancelar desde el panel y desde el portal del cliente.
 */
class CitaFuturaDemoSeeder extends Seeder
{
    public function run(): void
    {
        $fecha = Carbon::tomorrow();

        while ($fecha->isSunday()) {
            $fecha->addDay();
        }

        $definiciones = [
            [
                'cliente' => [
                    'nombre' => 'Ana Perez',
                    'telefono' => '71110001',
                    'email' => 'ana.perez@test.com',
                ],
                'empleado_telefono' => '70010001',
                'hora' => 10,
                'estado' => Cita::ESTADO_CONFIRMADA,
            ],
            [
                'cliente' => [
                    'nombre' => 'Valeria Saucedo',
                    'telefono' => '70014568',
                    'email' => 'valeria.saucedo@gmail.com',
                ],
                'empleado_telefono' => '70010002',
                'hora' => 11,
                'estado' => Cita::ESTADO_PENDIENTE,
            ],
        ];

        foreach ($definiciones as $definicion) {
            $cliente = Cliente::firstOrCreate(
                ['email' => $definicion['cliente']['email']],
                [
                    'nombre' => $definicion['cliente']['nombre'],
                    'telefono' => $definicion['cliente']['telefono'],
                    'consentimiento_aceptado' => true,
                    'consentimiento_en' => now(),
                    'consentimiento_version' => Cliente::CONSENTIMIENTO_VERSION,
                ],
            );

            $empleado = Empleado::with('servicios')
                ->where('telefono', $definicion['empleado_telefono'])
                ->first();

            if (! $empleado) {
                continue;
            }

            $servicio = $empleado->servicios->sortBy('id')->first();

            if (! $servicio) {
                continue;
            }

            $inicio = $fecha->copy()->setTime($definicion['hora'], 0);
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
                    'estado' => $definicion['estado'],
                ],
            );
        }
    }
}
