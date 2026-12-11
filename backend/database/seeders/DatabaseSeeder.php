<?php

namespace Database\Seeders;

use App\Models\Cliente;
use App\Models\Empleado;
use App\Models\HorarioDisponibilidad;
use App\Models\Rol;
use App\Models\Servicio;
use App\Models\TipoCorte;
use App\Models\Usuario;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Datos demo de Blackhound (barberia unica).
 *
 * Deja IDs estables que usan los ejemplos de la documentacion y la suite
 * de regresion: empleado 7 (Marco Diaz) y servicio 4 (Corte con diseno).
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $roles = $this->roles();

            $this->usuarioDemo('admin@blackhound.test', $roles[Rol::ADMIN]);
            Usuario::where('email', 'dueno@blackhound.test')->delete();

            $trabajador = $this->usuarioDemo('barbero@blackhound.test', $roles[Rol::TRABAJADOR]);
            $clienteUsuario = $this->usuarioDemo('cliente@blackhound.test', $roles[Rol::CLIENTE]);

            if (Cliente::query()->doesntExist()) {
                $this->datosDemo();
            }

            $this->normalizarBarberos();
            $this->vincularUsuarios($trabajador, $clienteUsuario);
        });

        $this->call(FotosBarberosDemoSeeder::class);
        $this->call(CalificacionDemoSeeder::class);
        $this->call(PagoDemoSeeder::class);
        $this->call(CitaFuturaDemoSeeder::class);
    }

    /**
     * @return array<string, Rol>
     */
    protected function roles(): array
    {
        $descripciones = [
            Rol::ADMIN => 'Dueño/administrador, acceso total y reportes.',
            Rol::TRABAJADOR => 'Trabajador/barbero, agenda y atención de citas.',
            Rol::CLIENTE => 'Cliente final, reserva y consulta sus citas.',
        ];

        $roles = [];
        foreach ($descripciones as $nombre => $descripcion) {
            $roles[$nombre] = Rol::updateOrCreate(
                ['nombre' => $nombre],
                ['descripcion' => $descripcion],
            );
        }

        return $roles;
    }

    protected function usuarioDemo(string $email, Rol $rol): Usuario
    {
        $usuario = Usuario::firstOrCreate(
            ['email' => $email],
            ['password' => 'secret123', 'rol_id' => $rol->id],
        );

        if ($usuario->rol_id !== $rol->id) {
            $usuario->update(['rol_id' => $rol->id]);
        }

        return $usuario;
    }

    protected function datosDemo(): void
    {
        $servicios = collect([
            ['nombre' => 'Corte clásico', 'duracion_min' => 30, 'precio' => 40.00, 'porcentaje_comision' => 85],
            ['nombre' => 'Corte + barba', 'duracion_min' => 45, 'precio' => 80.00, 'porcentaje_comision' => 85],
            ['nombre' => 'Tinte completo', 'duracion_min' => 90, 'precio' => 80.00, 'porcentaje_comision' => 85],
            ['nombre' => 'Corte con diseño', 'duracion_min' => 40, 'precio' => 50.00, 'porcentaje_comision' => 85],
        ])->map(fn (array $data) => Servicio::create($data));

        $empleados = collect([
            ['nombre' => 'Carlos Rojas', 'telefono' => '70010001', 'comision_base' => 35, 'fecha_ingreso' => '2024-03-01'],
            ['nombre' => 'Luis Fernández', 'telefono' => '70010002', 'comision_base' => 35, 'fecha_ingreso' => '2024-05-10'],
            ['nombre' => 'Andrés Salazar', 'telefono' => '70010003', 'comision_base' => 40, 'fecha_ingreso' => '2024-08-20'],
            ['nombre' => 'Diego Vargas', 'telefono' => '70010004', 'comision_base' => 35, 'fecha_ingreso' => '2025-01-05'],
            ['nombre' => 'Santiago Mendoza', 'telefono' => '70010005', 'comision_base' => 40, 'fecha_ingreso' => '2025-02-17'],
            ['nombre' => 'Jorge Castro', 'telefono' => '70010006', 'comision_base' => 30, 'fecha_ingreso' => '2025-04-02'],
            ['nombre' => 'Marco Díaz', 'telefono' => '70010007', 'comision_base' => 10, 'fecha_ingreso' => '2025-06-15'],
        ])->map(fn (array $data) => Empleado::create($data));

        collect([
            ['nombre' => 'Ana Perez', 'telefono' => '71110001', 'email' => 'ana.perez@test.com'],
            ['nombre' => 'Bruno Quispe', 'telefono' => '71110002', 'email' => 'bruno.quispe@test.com'],
            ['nombre' => 'Carla Flores', 'telefono' => '71110003', 'email' => 'carla.flores@test.com'],
            ['nombre' => 'Daniel Ortiz', 'telefono' => '71110004', 'email' => 'daniel.ortiz@test.com'],
            ['nombre' => 'Elena Ramos', 'telefono' => '71110005', 'email' => 'elena.ramos@test.com'],
        ])->each(fn (array $data) => Cliente::create([
            ...$data,
            'consentimiento_aceptado' => true,
            'consentimiento_en' => now(),
            'consentimiento_version' => Cliente::CONSENTIMIENTO_VERSION,
        ]));

        collect([
            ['nombre' => 'Corte clásico', 'descripcion' => 'Tijera y máquina, acabado natural.'],
            ['nombre' => 'Fade', 'descripcion' => 'Degradado alto, medio o bajo.'],
            ['nombre' => 'Corte + barba', 'descripcion' => 'Corte personalizado y perfilado de barba.'],
            ['nombre' => 'Diseño de barba', 'descripcion' => 'Perfilado y arreglo de barba.'],
        ])->each(fn (array $data) => TipoCorte::create($data));

        $this->asignarServicios($empleados, $servicios);
        $this->asignarHorarios($empleados);
    }

    protected function normalizarBarberos(): void
    {
        Empleado::where('telefono', '70010003')->update(['nombre' => 'Andrés Salazar']);
        Empleado::where('telefono', '70010005')->update(['nombre' => 'Santiago Mendoza']);
    }

    /**
     * @return array<string, string>
     */
    protected function cuentasBarberos(): array
    {
        return [
            '70010001' => 'barbero@blackhound.test',
            '70010002' => 'luis.fernandez@blackhound.test',
            '70010003' => 'andres.salazar@blackhound.test',
            '70010004' => 'diego.vargas@blackhound.test',
            '70010005' => 'santiago.mendoza@blackhound.test',
            '70010006' => 'jorge.castro@blackhound.test',
            '70010007' => 'marco.diaz@blackhound.test',
        ];
    }

    protected function vincularUsuarios(Usuario $trabajador, Usuario $clienteUsuario): void
    {
        $rolTrabajador = Rol::where('nombre', Rol::TRABAJADOR)->firstOrFail();

        $carlos = Empleado::where('telefono', '70010001')->first();

        if ($carlos && ! $carlos->usuario_id) {
            $carlos->update(['usuario_id' => $trabajador->id]);
        }

        foreach ($this->cuentasBarberos() as $telefono => $email) {
            $empleado = Empleado::where('telefono', $telefono)->first();

            if (! $empleado) {
                continue;
            }

            $usuario = $empleado->usuario;

            if ($usuario && $usuario->email !== $email) {
                continue;
            }

            $usuario ??= Usuario::firstOrCreate(
                ['email' => $email],
                ['password' => 'secret123', 'rol_id' => $rolTrabajador->id],
            );

            if ((int) $usuario->rol_id !== (int) $rolTrabajador->id) {
                $usuario->update(['rol_id' => $rolTrabajador->id]);
            }

            if (! $empleado->usuario_id) {
                $empleado->update(['usuario_id' => $usuario->id]);
            }
        }

        $cliente = Cliente::orderBy('id')->first();

        if ($cliente && ! $cliente->usuario_id) {
            $cliente->update(['usuario_id' => $clienteUsuario->id]);
        }
    }

    protected function asignarServicios($empleados, $servicios): void
    {
        $mapa = [
            0 => [0, 1, 3],
            1 => [0, 1],
            2 => [0, 2, 3],
            3 => [0, 1, 3],
            4 => [0, 2],
            5 => [0, 1],
            6 => [1, 3],
        ];

        foreach ($mapa as $indiceEmpleado => $indicesServicios) {
            $empleados[$indiceEmpleado]->servicios()->attach(
                collect($indicesServicios)->map(fn (int $i) => $servicios[$i]->id)->all()
            );
        }
    }

    protected function asignarHorarios($empleados): void
    {
        foreach ($empleados as $indice => $empleado) {
            if ($indice === 6) {
                HorarioDisponibilidad::create([
                    'empleado_id' => $empleado->id,
                    'dia_semana' => HorarioDisponibilidad::LUNES,
                    'hora_inicio' => '09:00:00',
                    'hora_fin' => '13:00:00',
                ]);

                foreach ([2, 3, 4, 5, 6] as $dia) {
                    HorarioDisponibilidad::create([
                        'empleado_id' => $empleado->id,
                        'dia_semana' => $dia,
                        'hora_inicio' => '09:00:00',
                        'hora_fin' => '18:00:00',
                    ]);
                }

                continue;
            }

            foreach ([1, 2, 3, 4, 5, 6] as $dia) {
                HorarioDisponibilidad::create([
                    'empleado_id' => $empleado->id,
                    'dia_semana' => $dia,
                    'hora_inicio' => '09:00:00',
                    'hora_fin' => '18:00:00',
                ]);
            }
        }
    }
}
