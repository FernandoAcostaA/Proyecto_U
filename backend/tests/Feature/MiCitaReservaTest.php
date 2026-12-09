<?php

namespace Tests\Feature;

use App\Models\Cita;
use App\Models\Recordatorio;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MiCitaReservaTest extends TestCase
{
    use DatabaseTransactions;
    use InteractuaConAgenda;

    private Usuario $clienteUsuario;

    protected function setUp(): void
    {
        parent::setUp();

        $this->prepararAgenda();

        $this->clienteUsuario = Usuario::create([
            'email' => 'cliente-reserva@test.com',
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

    public function test_cliente_autenticado_reserva_sin_pedir_nombre_ni_email(): void
    {
        Sanctum::actingAs($this->clienteUsuario);

        $inicio = $this->fechaHabil(2)->setTime(10, 0);

        $response = $this->postJson('/api/v1/mis-citas', [
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $inicio->format('Y-m-d H:i:s'),
            'consentimiento' => true,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.estado', Cita::ESTADO_CONFIRMADA)
            ->assertJsonPath('data.empleado.id', $this->empleado->id)
            ->assertJsonPath('data.servicio.id', $this->servicio->id);

        $cita = Cita::findOrFail($response->json('data.id'));

        $this->assertSame($this->cliente->id, $cita->cliente_id);
        $this->assertNull($cita->verificacion_token);

        $this->assertDatabaseHas('recordatorios', [
            'cita_id' => $cita->id,
            'tipo' => Recordatorio::TIPO_CONFIRMACION,
        ]);

        $this->assertDatabaseHas('recordatorios', [
            'cita_id' => $cita->id,
            'tipo' => Recordatorio::TIPO_RECORDATORIO,
        ]);
    }

    public function test_cliente_autenticado_solo_puede_tener_una_reserva_activa(): void
    {
        Sanctum::actingAs($this->clienteUsuario);

        $primerInicio = $this->fechaHabil(2)->setTime(10, 0);

        $this->postJson('/api/v1/mis-citas', [
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $primerInicio->format('Y-m-d H:i:s'),
            'consentimiento' => true,
        ])->assertCreated();

        $segundoInicio = $this->fechaHabil(2)->setTime(11, 0);

        $this->postJson('/api/v1/mis-citas', [
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $segundoInicio->format('Y-m-d H:i:s'),
            'consentimiento' => true,
        ])->assertStatus(422)
            ->assertJsonValidationErrors('cita')
            ->assertJsonPath(
                'errors.cita.0',
                'Ya existe una reserva activa con este correo o telefono. Cancelala o espera a que se complete antes de reservar nuevamente.',
            );
    }
}
