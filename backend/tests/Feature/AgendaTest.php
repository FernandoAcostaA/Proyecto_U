<?php

namespace Tests\Feature;

use App\Models\Cita;
use App\Models\Empleado;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AgendaTest extends TestCase
{
    use DatabaseTransactions;
    use InteractuaConAgenda;

    private Empleado $otroEmpleado;

    protected function setUp(): void
    {
        parent::setUp();

        $this->prepararAgenda();
        $this->otroEmpleado = Empleado::create([
            'nombre' => 'Barbero Dos',
            'telefono' => '78002803',
            'comision_base' => 35,
            'fecha_ingreso' => now()->subYear()->toDateString(),
        ]);

        Sanctum::actingAs($this->admin);
    }

    public function test_agenda_diaria_filtra_por_fecha_y_barbero(): void
    {
        $this->crearCita('2030-01-07 10:00:00', $this->empleado);
        $this->crearCita('2030-01-07 11:00:00', $this->empleado);
        $this->crearCita('2030-01-07 12:00:00', $this->otroEmpleado);
        $this->crearCita('2030-01-08 10:00:00', $this->empleado);

        $this->getJson('/api/v1/agenda?fecha=2030-01-07&empleado_id='.$this->empleado->id)
            ->assertOk()
            ->assertJsonPath('desde', '2030-01-07')
            ->assertJsonPath('hasta', '2030-01-07')
            ->assertJsonPath('total', 2)
            ->assertJsonCount(1, 'dias')
            ->assertJsonPath('dias.0.fecha', '2030-01-07')
            ->assertJsonPath('dias.0.total', 2)
            ->assertJsonPath('dias.0.citas.0.empleado.id', $this->empleado->id)
            ->assertJsonCount(1, 'por_empleado')
            ->assertJsonPath('por_empleado.0.empleado.id', $this->empleado->id);
    }

    public function test_agenda_semanal_devuelve_varios_dias_y_resumen_por_barbero(): void
    {
        $this->crearCita('2030-01-07 10:00:00', $this->empleado);
        $this->crearCita('2030-01-07 11:00:00', $this->empleado);
        $this->crearCita('2030-01-07 12:00:00', $this->otroEmpleado);
        $this->crearCita('2030-01-08 10:00:00', $this->empleado);

        $this->getJson('/api/v1/agenda?desde=2030-01-07&hasta=2030-01-08')
            ->assertOk()
            ->assertJsonPath('total', 4)
            ->assertJsonCount(2, 'dias')
            ->assertJsonPath('dias.0.total', 3)
            ->assertJsonPath('dias.1.total', 1)
            ->assertJsonCount(2, 'por_empleado');
    }

    public function test_agenda_valida_formato_de_fecha(): void
    {
        $this->getJson('/api/v1/agenda?fecha=07-01-2030')
            ->assertStatus(422)
            ->assertJsonValidationErrors('fecha');
    }

    private function crearCita(string $inicio, Empleado $empleado): Cita
    {
        $inicio = Carbon::parse($inicio);

        return Cita::create([
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $inicio,
            'fecha_hora_fin' => $inicio->copy()->addMinutes(30),
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);
    }
}
