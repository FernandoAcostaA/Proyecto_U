<?php

namespace Database\Seeders;

use App\Models\Cita;
use App\Models\Cliente;
use App\Models\Comision;
use App\Models\Empleado;
use App\Models\Pago;
use App\Models\Servicio;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * Citas completadas con pago y comision para que la caja del dia tenga
 * movimientos de prueba (metodos, estados y comisiones variadas).
 */
class PagoDemoSeeder extends Seeder
{
    public function run(): void
    {
        $empleados = Empleado::with('servicios')->where('activo', true)->orderBy('id')->get();

        if ($empleados->isEmpty()) {
            return;
        }

        $clientes = $this->clientesDemo();

        $metodos = [
            Pago::METODO_EFECTIVO,
            Pago::METODO_TARJETA,
            Pago::METODO_TRANSFERENCIA,
            Pago::METODO_OTRO,
            Pago::METODO_EFECTIVO,
            Pago::METODO_TARJETA,
            Pago::METODO_TRANSFERENCIA,
        ];

        $estadosPago = [
            Pago::ESTADO_PAGADO,
            Pago::ESTADO_PAGADO,
            Pago::ESTADO_PAGADO,
            Pago::ESTADO_REEMBOLSADO,
            Pago::ESTADO_PAGADO,
            Pago::ESTADO_PAGADO,
            Pago::ESTADO_PAGADO,
        ];

        $estadosComision = [
            Comision::ESTADO_PAGADO,
            Comision::ESTADO_PENDIENTE,
            Comision::ESTADO_PAGADO,
            Comision::ESTADO_PENDIENTE,
            Comision::ESTADO_PAGADO,
            Comision::ESTADO_PENDIENTE,
            Comision::ESTADO_PENDIENTE,
        ];

        $hoy = Carbon::today();

        foreach ($empleados as $indice => $empleado) {
            $servicios = $empleado->servicios->sortBy('id')->values();

            /** @var Servicio|null $servicio */
            $servicio = $servicios->get($indice % max(1, $servicios->count()))
                ?? Servicio::orderBy('id')->first();

            if (! $servicio) {
                continue;
            }

            $cliente = $clientes[$indice % count($clientes)];
            $inicio = $hoy->copy()->setTime(9 + ($indice % 8), 0);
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
                    'calificacion_token' => (string) Str::uuid(),
                ],
            );

            if ($cita->estado !== Cita::ESTADO_COMPLETADA) {
                continue;
            }

            $porcentajeBarbero = (float) $servicio->porcentaje_comision;

            if ($porcentajeBarbero <= 0) {
                $porcentajeBarbero = (float) config('blackhound.comision_barbero_porcentaje', 85);
            }

            $porcentajeBarbero = min(100, max(0, $porcentajeBarbero));
            $porcentajeBarberia = round(100 - $porcentajeBarbero, 2);
            $montoBarbero = round((float) $servicio->precio * ($porcentajeBarbero / 100), 2);
            $montoBarberia = round((float) $servicio->precio - $montoBarbero, 2);

            Comision::firstOrCreate(
                ['cita_id' => $cita->id],
                [
                    'empleado_id' => $empleado->id,
                    'monto' => $montoBarbero,
                    'porcentaje_barbero' => $porcentajeBarbero,
                    'porcentaje_barberia' => $porcentajeBarberia,
                    'monto_barberia' => $montoBarberia,
                    'estado_pago' => $estadosComision[$indice % count($estadosComision)],
                ],
            );

            Pago::firstOrCreate(
                ['cita_id' => $cita->id],
                [
                    'monto' => $servicio->precio,
                    'metodo' => $metodos[$indice % count($metodos)],
                    'estado' => $estadosPago[$indice % count($estadosPago)],
                    'pagado_en' => $fin,
                ],
            );
        }
    }

    /**
     * @return array<int, Cliente>
     */
    protected function clientesDemo(): array
    {
        $datos = [
            ['nombre' => 'Rodrigo Mamani', 'telefono' => '70014567', 'email' => 'rodrigo.mamani@gmail.com'],
            ['nombre' => 'Valeria Saucedo', 'telefono' => '70014568', 'email' => 'valeria.saucedo@gmail.com'],
            ['nombre' => 'Gustavo Rojas', 'telefono' => '70014569', 'email' => 'gustavo.rojas@gmail.com'],
            ['nombre' => 'Camila Arteaga', 'telefono' => '70014570', 'email' => 'camila.arteaga@gmail.com'],
            ['nombre' => 'Sebastian Paredes', 'telefono' => '70014571', 'email' => 'sebastian.paredes@gmail.com'],
            ['nombre' => 'Andrea Villarroel', 'telefono' => '70014572', 'email' => 'andrea.villarroel@gmail.com'],
            ['nombre' => 'Erick Salvatierra', 'telefono' => '70014573', 'email' => 'erick.salvatierra@gmail.com'],
        ];

        return array_map(fn (array $cliente) => Cliente::firstOrCreate(
            ['email' => $cliente['email']],
            [
                'nombre' => $cliente['nombre'],
                'telefono' => $cliente['telefono'],
                'consentimiento_aceptado' => true,
                'consentimiento_en' => now(),
                'consentimiento_version' => Cliente::CONSENTIMIENTO_VERSION,
            ],
        ), $datos);
    }
}
