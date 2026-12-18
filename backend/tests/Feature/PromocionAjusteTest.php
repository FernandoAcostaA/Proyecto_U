<?php

namespace Tests\Feature;

use App\Models\Cita;
use App\Models\Comision;
use App\Models\Pago;
use App\Models\Promocion;
use App\Models\Rol;
use App\Models\Servicio;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PromocionAjusteTest extends TestCase
{
    use DatabaseTransactions;
    use InteractuaConAgenda;

    protected function setUp(): void
    {
        parent::setUp();

        $this->prepararAgenda();
    }

    public function test_admin_puede_crear_y_listar_promociones(): void
    {
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/v1/promociones', [
            'nombre' => 'Oferta fin de mes',
            'servicio_id' => $this->servicio->id,
            'fecha_inicio' => now()->toDateString(),
            'fecha_fin' => now()->addDays(7)->toDateString(),
            'porcentaje_descuento' => 20,
        ])->assertCreated()
            ->assertJsonPath('data.nombre', 'Oferta fin de mes')
            ->assertJsonPath('data.servicio_id', $this->servicio->id);

        $this->assertDatabaseHas('promociones', [
            'nombre' => 'Oferta fin de mes',
            'porcentaje_descuento' => 20,
        ]);

        $this->getJson('/api/v1/promociones')
            ->assertOk()
            ->assertJsonPath('data.0.nombre', 'Oferta fin de mes');
    }

    public function test_trabajador_no_puede_crear_promociones(): void
    {
        $trabajador = Usuario::create([
            'email' => 'trabajador-promo@test.com',
            'password' => bcrypt('secret123'),
            'rol_id' => Rol::firstOrCreate(
                ['nombre' => Rol::TRABAJADOR],
                ['descripcion' => 'Trabajador'],
            )->id,
        ]);

        Sanctum::actingAs($trabajador);

        $this->postJson('/api/v1/promociones', [
            'nombre' => 'Oferta no autorizada',
            'fecha_inicio' => now()->toDateString(),
            'fecha_fin' => now()->addDays(3)->toDateString(),
            'porcentaje_descuento' => 10,
        ])->assertStatus(403);
    }

    public function test_promocion_vencida_no_se_incluye_en_el_catalogo(): void
    {
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/v1/promociones', [
            'nombre' => 'Oferta vencida',
            'fecha_inicio' => now()->subDays(10)->toDateString(),
            'fecha_fin' => now()->subDays(5)->toDateString(),
            'porcentaje_descuento' => 15,
        ])->assertCreated();

        $catalogo = $this->getJson('/api/v1/publico/catalogo')->assertOk()->json();
        $servicioJson = collect($catalogo['servicios'])->firstWhere('id', $this->servicio->id);

        $this->assertNotEmpty($servicioJson);
        $this->assertIsArray($servicioJson['promociones']);
        $this->assertSame([], $servicioJson['promociones']);
    }

    public function test_promocion_vigente_se_incluye_en_el_catalogo_publico(): void
    {
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/v1/promociones', [
            'nombre' => 'Oferta de hoy',
            'servicio_id' => $this->servicio->id,
            'fecha_inicio' => now()->subDay()->toDateString(),
            'fecha_fin' => now()->addDay()->toDateString(),
            'porcentaje_descuento' => 20,
        ])->assertCreated();

        $catalogo = $this->getJson('/api/v1/publico/catalogo')->assertOk()->json();
        $servicioJson = collect($catalogo['servicios'])->firstWhere('id', $this->servicio->id);

        $this->assertCount(1, $servicioJson['promociones']);
        $this->assertSame('Oferta de hoy', $servicioJson['promociones'][0]['nombre']);
    }

    public function test_completar_cita_con_promocion_aplica_descuento_al_pago_y_comision(): void
    {
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/v1/promociones', [
            'nombre' => '20% hoy',
            'servicio_id' => $this->servicio->id,
            'fecha_inicio' => now()->subDay()->toDateString(),
            'fecha_fin' => now()->addDay()->toDateString(),
            'porcentaje_descuento' => 20,
        ])->assertCreated();

        $cita = Cita::create([
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => now()->subHour(),
            'fecha_hora_fin' => now()->subHour()->addMinutes(30),
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);

        $this->postJson('/api/v1/citas/'.$cita->id.'/completar')->assertOk();

        // Precio 25 con 20% de descuento = 20.00
        $this->assertDatabaseHas('pagos', [
            'cita_id' => $cita->id,
            'monto' => 20.00,
        ]);

        // Comision del servicio (40%) sobre el precio con descuento
        $this->assertDatabaseHas('comisiones', [
            'cita_id' => $cita->id,
            'monto' => 8.00,
            'monto_barberia' => 12.00,
            'porcentaje_barbero' => 40,
            'estado_pago' => Comision::ESTADO_PENDIENTE,
        ]);
    }

    public function test_admin_puede_actualizar_las_comisiones_globales(): void
    {
        $servicioGlobal = Servicio::create([
            'nombre' => 'Corte Global',
            'duracion_min' => 30,
            'precio' => 100,
        ]);

        Sanctum::actingAs($this->admin);

        $this->getJson('/api/v1/ajustes')
            ->assertOk()
            ->assertJsonPath('data.comision_barberia_porcentaje', 15);

        $respuesta = $this->putJson('/api/v1/ajustes', [
            'comision_barbero_porcentaje' => 70,
        ])->assertOk();

        $this->assertEqualsWithDelta(70, $respuesta->json('data.comision_barbero_porcentaje'), 0.01);
        $this->assertEqualsWithDelta(30, $respuesta->json('data.comision_barberia_porcentaje'), 0.01);

        // El servicio que usaba el porcentaje global (85) pasa al nuevo (70)
        $this->assertDatabaseHas('servicios', [
            'id' => $servicioGlobal->id,
            'porcentaje_comision' => 70,
        ]);

        // El servicio con porcentaje propio no cambia
        $this->assertDatabaseHas('servicios', [
            'id' => $this->servicio->id,
            'porcentaje_comision' => 40,
        ]);

        $this->assertDatabaseHas('configuraciones', [
            'clave' => 'comision_barbero_porcentaje',
            'valor' => '70',
        ]);
    }

    public function test_ajustes_rechaza_porcentaje_fuera_de_rango(): void
    {
        Sanctum::actingAs($this->admin);

        $this->putJson('/api/v1/ajustes', [
            'comision_barbero_porcentaje' => 150,
        ])->assertStatus(422)
            ->assertJsonValidationErrors('comision_barbero_porcentaje');
    }

    public function test_comision_global_no_afecta_servicios_con_porcentaje_propio(): void
    {
        // Ajuste de comision global no afecta el cálculo cuando el servicio tiene porcentaje propio
        Sanctum::actingAs($this->admin);

        $this->putJson('/api/v1/ajustes', [
            'comision_barbero_porcentaje' => 60,
        ])->assertOk();

        $cita = Cita::create([
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => now()->subHour(),
            'fecha_hora_fin' => now()->subHour()->addMinutes(30),
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);

        $this->postJson('/api/v1/citas/'.$cita->id.'/completar')->assertOk();

        $this->assertDatabaseHas('comisiones', [
            'cita_id' => $cita->id,
            'porcentaje_barbero' => 40,
        ]);
    }
}
