<?php

namespace Tests\Feature;

use App\Models\Cita;
use App\Models\Empleado;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CitaScopingTest extends TestCase
{
    use DatabaseTransactions;
    use InteractuaConAgenda;

    private Empleado $otroEmpleado;

    private Usuario $trabajador;

    private Cita $citaPropia;

    private Cita $citaAjena;

    protected function setUp(): void
    {
        parent::setUp();

        $this->prepararAgenda();

        $this->otroEmpleado = Empleado::create([
            'nombre' => 'Barbero Ajeno',
            'telefono' => '78002901',
            'comision_base' => 35,
            'fecha_ingreso' => now()->subYear()->toDateString(),
        ]);

        $this->trabajador = Usuario::create([
            'email' => 'barbero-scoping@test.com',
            'password' => bcrypt('secret123'),
            'rol_id' => Rol::firstOrCreate([
                'nombre' => Rol::TRABAJADOR,
            ], [
                'descripcion' => 'Barbero',
            ])->id,
        ]);

        $this->empleado->update(['usuario_id' => $this->trabajador->id]);

        $inicio = Carbon::parse('2030-01-07 10:00:00');

        $this->citaPropia = Cita::create([
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $inicio,
            'fecha_hora_fin' => $inicio->copy()->addMinutes(30),
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);

        $this->citaAjena = Cita::create([
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->otroEmpleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $inicio->copy()->addHour(),
            'fecha_hora_fin' => $inicio->copy()->addMinutes(90),
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);

        Sanctum::actingAs($this->trabajador);
    }

    public function test_barbero_solo_ve_sus_citas_en_el_listado_y_la_agenda(): void
    {
        $this->getJson('/api/v1/citas')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $this->citaPropia->id)
            ->assertJsonPath('data.0.empleado.id', $this->empleado->id);

        $this->getJson('/api/v1/agenda?fecha=2030-01-07&empleado_id='.$this->otroEmpleado->id)
            ->assertOk()
            ->assertJsonPath('empleado_id', $this->empleado->id)
            ->assertJsonPath('total', 1)
            ->assertJsonPath('dias.0.citas.0.id', $this->citaPropia->id);
    }

    public function test_barbero_no_puede_ver_ni_modificar_citas_ajenas(): void
    {
        $this->getJson('/api/v1/citas/'.$this->citaAjena->id)->assertForbidden();
        $this->getJson('/api/v1/citas/'.$this->citaPropia->id)->assertOk();

        $this->patchJson('/api/v1/citas/'.$this->citaAjena->id.'/estado', [
            'estado' => Cita::ESTADO_CANCELADA,
        ])->assertForbidden();

        $this->patchJson('/api/v1/citas/'.$this->citaAjena->id.'/reprogramar', [
            'fecha_hora_inicio' => $this->fechaHabil(4)->setTime(10, 0)->format('Y-m-d H:i:s'),
        ])->assertForbidden();

        $this->postJson('/api/v1/citas/'.$this->citaAjena->id.'/completar')->assertForbidden();
        $this->deleteJson('/api/v1/citas/'.$this->citaAjena->id)->assertForbidden();

        $this->assertDatabaseHas('citas', [
            'id' => $this->citaAjena->id,
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);
    }

    public function test_barbero_puede_cambiar_el_estado_de_su_cita(): void
    {
        $this->patchJson('/api/v1/citas/'.$this->citaPropia->id.'/estado', [
            'estado' => Cita::ESTADO_CANCELADA,
        ])->assertOk()
            ->assertJsonPath('data.estado', Cita::ESTADO_CANCELADA);

        $this->assertDatabaseHas('citas', [
            'id' => $this->citaPropia->id,
            'estado' => Cita::ESTADO_CANCELADA,
        ]);
    }

    public function test_barbero_puede_crear_sus_citas_y_consultar_opciones_de_clientes(): void
    {
        $fecha = $this->fechaHabil(2)->setTime(10, 0);

        $response = $this->postJson('/api/v1/citas', [
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $fecha->format('Y-m-d H:i:s'),
        ])->assertCreated()
            ->assertJsonPath('data.empleado.id', $this->empleado->id);

        $this->assertDatabaseHas('citas', [
            'id' => $response->json('data.id'),
            'empleado_id' => $this->empleado->id,
        ]);

        $this->getJson('/api/v1/clientes/opciones')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $this->cliente->id);

        $this->getJson('/api/v1/clientes')->assertForbidden();
        $this->getJson('/api/v1/usuarios')->assertForbidden();
        $this->getJson('/api/v1/empleados')->assertForbidden();
        $this->getJson('/api/v1/pagos')->assertForbidden();
        $this->postJson('/api/v1/citas/'.$this->citaPropia->id.'/qr')->assertForbidden();
    }

    public function test_barbero_no_puede_crear_citas_para_otro_barbero(): void
    {
        $fecha = $this->fechaHabil(3)->setTime(10, 0);

        $this->postJson('/api/v1/citas', [
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->otroEmpleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $fecha->format('Y-m-d H:i:s'),
        ])->assertForbidden();
    }
}
