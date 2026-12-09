<?php

namespace Tests\Feature;

use App\Models\Cita;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AvisoCancelacionTest extends TestCase
{
    use DatabaseTransactions;
    use InteractuaConAgenda;

    private Usuario $barbero;

    private Usuario $clienteUsuario;

    protected function setUp(): void
    {
        parent::setUp();

        $this->prepararAgenda();

        $this->barbero = Usuario::create([
            'email' => 'barbero-avisos@test.com',
            'password' => bcrypt('secret123'),
            'rol_id' => Rol::firstOrCreate([
                'nombre' => Rol::TRABAJADOR,
            ], [
                'descripcion' => 'Trabajador',
            ])->id,
            'email_verified_at' => now(),
        ]);

        $this->empleado->update(['usuario_id' => $this->barbero->id]);

        $this->clienteUsuario = Usuario::create([
            'email' => 'cliente-avisos@test.com',
            'password' => bcrypt('secret123'),
            'rol_id' => Rol::firstOrCreate([
                'nombre' => Rol::CLIENTE,
            ], [
                'descripcion' => 'Cliente',
            ])->id,
            'email_verified_at' => now(),
        ]);

        $this->cliente->update(['usuario_id' => $this->clienteUsuario->id]);
    }

    public function test_cancelacion_del_cliente_avisa_al_barbero_y_a_los_admins(): void
    {
        $cita = $this->crearCita();

        Sanctum::actingAs($this->clienteUsuario);

        $this->postJson('/api/v1/mis-citas/'.$cita->id.'/cancelar')
            ->assertOk()
            ->assertJsonPath('data.estado', Cita::ESTADO_CANCELADA);

        $this->assertDatabaseHas('citas', [
            'id' => $cita->id,
            'estado' => Cita::ESTADO_CANCELADA,
        ]);

        $this->assertDatabaseHas('notifications', [
            'notifiable_type' => Usuario::class,
            'notifiable_id' => $this->barbero->id,
        ]);

        $this->assertDatabaseHas('notifications', [
            'notifiable_type' => Usuario::class,
            'notifiable_id' => $this->admin->id,
        ]);

        $this->assertDatabaseMissing('notifications', [
            'notifiable_type' => Usuario::class,
            'notifiable_id' => $this->clienteUsuario->id,
        ]);

        $data = $this->barbero->notifications()->firstOrFail()->data;

        $this->assertSame('cita_cancelada', $data['tipo']);
        $this->assertSame('Cliente Agenda canceló una cita', $data['titulo']);
        $this->assertSame('portal', $data['origen']);
        $this->assertSame($cita->id, $data['cita_id']);
    }

    public function test_api_de_avisos_lista_y_marca_como_leido_solo_para_el_destinatario(): void
    {
        $cita = $this->crearCita();

        Sanctum::actingAs($this->clienteUsuario);
        $this->postJson('/api/v1/mis-citas/'.$cita->id.'/cancelar')->assertOk();

        $otroBarbero = Usuario::create([
            'email' => 'otro-barbero-avisos@test.com',
            'password' => bcrypt('secret123'),
            'rol_id' => $this->barbero->rol_id,
            'email_verified_at' => now(),
        ]);

        Sanctum::actingAs($otroBarbero);
        $this->getJson('/api/v1/avisos')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonPath('no_leidos', 0);

        Sanctum::actingAs($this->barbero);
        $response = $this->getJson('/api/v1/avisos')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.tipo', 'cita_cancelada')
            ->assertJsonPath('data.0.leida', false)
            ->assertJsonPath('no_leidos', 1);

        $avisoId = $response->json('data.0.id');

        $this->getJson('/api/v1/avisos/no-leidos')
            ->assertOk()
            ->assertJsonPath('no_leidos', 1);

        $this->patchJson('/api/v1/avisos/'.$avisoId.'/leer')
            ->assertOk()
            ->assertJsonPath('no_leidos', 0);

        $this->getJson('/api/v1/avisos')
            ->assertOk()
            ->assertJsonPath('data.0.leida', true)
            ->assertJsonPath('no_leidos', 0);

        $this->patchJson('/api/v1/avisos/leer-todas')
            ->assertOk()
            ->assertJsonPath('no_leidos', 0);
    }

    private function crearCita(): Cita
    {
        $inicio = $this->fechaHabil(2)->setTime(10, 0);

        return Cita::create([
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $inicio,
            'fecha_hora_fin' => $inicio->copy()->addMinutes($this->servicio->duracion_min),
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);
    }
}
