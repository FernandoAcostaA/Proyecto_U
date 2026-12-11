<?php

namespace Database\Seeders;

use App\Models\Calificacion;
use App\Models\Cita;
use App\Models\Cliente;
use App\Models\Empleado;
use App\Models\Servicio;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

/**
 * Calificaciones de demostracion para que el catalogo, el listado de
 * empleados y el panel de calificaciones tengan datos visibles.
 */
class CalificacionDemoSeeder extends Seeder
{
    public function run(): void
    {
        $cliente = Cliente::firstOrCreate(
            ['email' => 'calificacion.demo@blackhound.test'],
            [
                'nombre' => 'Cliente Calificación Demo',
                'telefono' => '70018888',
                'consentimiento_aceptado' => true,
                'consentimiento_en' => now(),
                'consentimiento_version' => Cliente::CONSENTIMIENTO_VERSION,
            ],
        );

        $empleados = Empleado::with('servicios')->where('activo', true)->orderBy('id')->get();

        if ($empleados->isEmpty()) {
            return;
        }

        $puntajes = [
            [5, 5, 5],
            [4, 5, 4],
            [5, 4, 5],
            [4, 4, 4],
            [5, 5, 5],
            [3, 4, 4],
            [5, 4, 4],
            [4, 4, 5],
            [5, 5, 4],
            [4, 3, 4],
            [5, 4, 5],
            [4, 5, 5],
            [5, 4, 5],
            [3, 3, 4],
            [4, 4, 4],
            [5, 5, 5],
            [4, 4, 3],
            [5, 4, 4],
            [5, 5, 4],
            [4, 5, 5],
            [4, 4, 4],
        ];

        $comentarios = [
            'Excelente corte, muy profesional.',
            'Buen fade y trato amable.',
            'Me gustó el acabado, volveré.',
            'Muy buena atención y puntualidad.',
            'Corte limpio y prolijo.',
            'El barbero entendió exactamente lo que pedí.',
            'Ambiente cómodo y buen servicio.',
            'Quedé conforme con el resultado.',
        ];

        $indice = 0;

        foreach ($empleados as $empleadoIndice => $empleado) {
            /** @var Servicio|null $servicio */
            $servicio = $empleado->servicios->sortBy('id')->first() ?? Servicio::orderBy('id')->first();

            if (! $servicio) {
                continue;
            }

            for ($numero = 0; $numero < 3; $numero++) {
                $inicio = Carbon::create(2026, 9, 2, 10 + $numero, 0, 0)
                    ->addDays(($empleadoIndice * 3) + $numero);

                while ($inicio->isSunday()) {
                    $inicio->addDay();
                }

                $fin = $inicio->copy()->addMinutes((int) $servicio->duracion_min);

                $cita = Cita::firstOrCreate(
                    [
                        'cliente_id' => $cliente->id,
                        'empleado_id' => $empleado->id,
                        'fecha_hora_inicio' => $inicio,
                    ],
                    [
                        'servicio_id' => $servicio->id,
                        'fecha_hora_fin' => $fin,
                        'estado' => Cita::ESTADO_COMPLETADA,
                    ],
                );

                [$estrellas, $barbero, $atencion] = $puntajes[$indice % count($puntajes)];
                $comentario = $comentarios[$indice % count($comentarios)];

                $calificacion = Calificacion::firstOrCreate(
                    ['cita_id' => $cita->id],
                    [
                        'empleado_id' => $empleado->id,
                        'servicio_id' => $servicio->id,
                        'estrellas' => $estrellas,
                        'estrellas_barbero' => $barbero,
                        'estrellas_atencion' => $atencion,
                        'comentario' => $comentario,
                        'origen' => $indice % 2 === 0
                            ? Calificacion::ORIGEN_CLIENTE
                            : Calificacion::ORIGEN_PANEL,
                    ],
                );

                if ($calificacion->wasRecentlyCreated) {
                    $calificacion->forceFill([
                        'created_at' => $fin,
                        'updated_at' => $fin,
                    ])->saveQuietly();
                }

                $indice++;
            }
        }
    }
}
