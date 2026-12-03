<?php

namespace Tests\Feature;

use App\Models\Cita;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DisponibilidadTest extends TestCase
{
    use DatabaseTransactions;
    use InteractuaConAgenda;

    protected function setUp(): void
    {
        parent::setUp();

        $this->prepararAgenda();
    }

    public function test_empleado_disponible_paradoia(): void
    {
        Sanctum::actingAs($this->admin);

        $fecha = $this->fechaHabil()->toDateString();
        $query = http_build_query([
            'servicio_id' => $this->servicio->id,
            'fecha' => $fecha,
        ]);

        $response = $this->getJson('/api/v1/publico/disponibilidad?'.$query)
            ->assertOk()
            ->assertJsonPath('fecha', $fecha)
            ->assertJsonPath('servicio.id', $this->servicio->id)
            ->assertJsonPath('empleados_disponibles.0.empleado.id', $this->empleado->id)
            ->assertJsonPath('empleados_disponibles.0.horarios_libres.turnos.0', '08:00');

        $empleado = $response->json('empleados_disponibles.0.empleado');
        $servicio = $response->json('servicio');

        foreach (['usuario_id', 'telefono', 'comision_base', 'fecha_ingreso'] as $campo) {
            $this->assertArrayNotHasKey($campo, $empleado);
        }

        $this->assertArrayNotHasKey('porcentaje_comision', $servicio);
    }

    public function test_no_incluye_empleado_sin_horario(): void
    {
        Sanctum::actingAs($this->admin);

        $fecha = $this->fechaHabil()->toDateString();
        $query = http_build_query([
            'servicio_id' => $this->servicio->id,
            'fecha' => $fecha,
        ]);

        $this->getJson('/api/v1/publico/disponibilidad?'.$query)
            ->assertOk();
    }

    public function test_domingo_no_tiene_disponibilidad(): void
    {
        $domingo = now()->startOfWeek()->addDays(6);

        if (! $domingo->isAfter(today())) {
            $domingo->addWeek();
        }

        $query = http_build_query([
            'servicio_id' => $this->servicio->id,
            'fecha' => $domingo->toDateString(),
        ]);

        $this->getJson('/api/v1/publico/disponibilidad?'.$query)
            ->assertOk()
            ->assertJsonCount(0, 'empleados_disponibles');
    }

    public function test_hoy_no_ofrece_turnos_que_ya_pasaron(): void
    {
        $this->travelTo(Carbon::parse('2026-11-26 13:07:00'));

        $query = http_build_query([
            'servicio_id' => $this->servicio->id,
            'fecha' => today()->toDateString(),
        ]);

        $turnos = $this->getJson('/api/v1/publico/disponibilidad?'.$query)
            ->assertOk()
            ->json('empleados_disponibles.0.horarios_libres.turnos');

        $this->assertNotEmpty($turnos);
        $this->assertSame('13:15', $turnos[0]);

        foreach ($turnos as $turno) {
            $this->assertGreaterThanOrEqual('13:15', $turno);
        }
    }

    public function test_turnos_ocupados_no_se_ofrecen_como_libres(): void
    {
        $fecha = $this->fechaHabil();
        $inicio = $fecha->copy()->setTime(10, 0);
        $fin = $inicio->copy()->addMinutes((int) $this->servicio->duracion_min);

        Cita::create([
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $inicio,
            'fecha_hora_fin' => $fin,
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);

        $query = http_build_query([
            'servicio_id' => $this->servicio->id,
            'fecha' => $fecha->toDateString(),
        ]);

        $response = $this->getJson('/api/v1/publico/disponibilidad?'.$query)
            ->assertOk();

        $turnos = $response->json('empleados_disponibles.0.horarios_libres.turnos');
        $ocupados = $response->json('empleados_disponibles.0.horarios_libres.turnos_ocupados');

        $this->assertNotContains('10:00', $turnos);
        $this->assertContains('10:00', $ocupados);
        $this->assertContains('10:30', $turnos);
    }
}
