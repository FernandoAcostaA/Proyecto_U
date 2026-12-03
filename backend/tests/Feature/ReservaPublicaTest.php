<?php

namespace Tests\Feature;

use App\Jobs\EnviarNotificacionJob;
use App\Models\Cita;
use App\Models\Cliente;
use App\Models\Empleado;
use App\Models\HorarioDisponibilidad;
use App\Models\Recordatorio;
use App\Models\Rol;
use App\Models\Servicio;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Mail\Transport\ArrayTransport;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Laravel\Sanctum\Sanctum;
use Symfony\Component\Mime\Email;
use Tests\TestCase;

class ReservaPublicaTest extends TestCase
{
    use DatabaseTransactions;

    private Empleado $empleado;

    private Servicio $servicio;

    protected function setUp(): void
    {
        parent::setUp();

        $this->empleado = Empleado::create([
            'nombre' => 'Barbero Test',
            'telefono' => '78000001',
            'comision_base' => 40,
            'fecha_ingreso' => now()->subYear()->toDateString(),
        ]);

        $this->servicio = Servicio::create([
            'nombre' => 'Corte Test',
            'duracion_min' => 30,
            'precio' => 25,
            'porcentaje_comision' => 40,
        ]);

        $this->empleado->servicios()->attach($this->servicio->id);

        foreach (range(0, 6) as $dia) {
            HorarioDisponibilidad::create([
                'empleado_id' => $this->empleado->id,
                'dia_semana' => $dia,
                'hora_inicio' => '08:00:00',
                'hora_fin' => '20:00:00',
            ]);
        }
    }

    public function test_reserva_publica_se_confirma_con_el_token(): void
    {
        $response = $this->postJson('/api/v1/publico/citas', $this->payload(10));

        $response->assertCreated()
            ->assertJsonPath('data.estado', Cita::ESTADO_PENDIENTE_VERIFICACION);

        $data = $response->json('data');
        $this->assertArrayNotHasKey('cliente', $data);

        foreach (['usuario_id', 'telefono', 'comision_base', 'fecha_ingreso'] as $campo) {
            $this->assertArrayNotHasKey($campo, $data['empleado']);
        }

        $this->assertArrayNotHasKey('porcentaje_comision', $data['servicio']);

        $token = $response->json('verificacion.token');
        $citaId = $response->json('data.id');

        $this->assertNotEmpty($token);

        $this->getJson('/api/v1/publico/citas/confirmar/'.$token)
            ->assertOk()
            ->assertJsonPath('data.estado', Cita::ESTADO_CONFIRMADA);

        $this->assertDatabaseHas('citas', [
            'id' => $citaId,
            'estado' => Cita::ESTADO_CONFIRMADA,
            'verificacion_token' => $token,
        ]);

        $this->getJson('/api/v1/publico/citas/confirmar/'.$token)
            ->assertStatus(422)
            ->assertJsonValidationErrors('token');
    }

    public function test_confirmacion_envia_whatsapp_con_prefijo_boliviano(): void
    {
        Queue::fake();

        $response = $this->postJson('/api/v1/publico/citas', [
            ...$this->payload(10),
            'telefono' => '+591 78138207',
        ])->assertCreated();

        $token = $response->json('verificacion.token');
        $citaId = $response->json('data.id');

        $this->getJson('/api/v1/publico/citas/confirmar/'.$token)
            ->assertOk()
            ->assertJsonPath('data.estado', Cita::ESTADO_CONFIRMADA);

        $this->assertDatabaseHas('clientes', [
            'telefono' => '78138207',
        ]);

        $confirmacion = Recordatorio::where('cita_id', $citaId)
            ->where('tipo', Recordatorio::TIPO_CONFIRMACION)
            ->firstOrFail();

        $this->assertSame(Recordatorio::CANAL_WHATSAPP, $confirmacion->canal);
        $this->assertSame('78138207', $confirmacion->destino);
        $this->assertSame(Recordatorio::ESTADO_ENVIADO, $confirmacion->estado);
        $this->assertStringContainsString('realizada y confirmada', $confirmacion->mensaje);
        $this->assertStringContainsString('Bs ', $confirmacion->mensaje);

        Queue::assertPushed(EnviarNotificacionJob::class);
    }

    public function test_enlace_de_confirmacion_redirige_al_frontend_en_navegador(): void
    {
        $response = $this->postJson('/api/v1/publico/citas', $this->payload(10));

        $token = $response->json('verificacion.token');

        $response = $this->get('/api/v1/publico/citas/confirmar/'.$token);

        $response->assertRedirect();
        $this->assertStringContainsString(
            '/reserva/confirmada?estado=confirmada',
            (string) $response->headers->get('Location'),
        );
        $this->assertStringContainsString(
            'publico=1',
            (string) $response->headers->get('Location'),
        );

        $response = $this->get('/api/v1/publico/citas/confirmar/'.$token);

        $response->assertRedirect();
        $this->assertStringContainsString(
            '/reserva/confirmada?estado=ya_confirmada',
            (string) $response->headers->get('Location'),
        );
        $this->assertStringContainsString(
            'publico=1',
            (string) $response->headers->get('Location'),
        );
    }

    public function test_verificacion_envia_email_con_boton_para_confirmar(): void
    {
        $response = $this->postJson('/api/v1/publico/citas', $this->payload(10))
            ->assertCreated();

        $token = $response->json('verificacion.token');

        $transport = Mail::getSymfonyTransport();
        $this->assertInstanceOf(ArrayTransport::class, $transport);

        $message = $transport->messages()->last()->getOriginalMessage();
        $this->assertInstanceOf(Email::class, $message);

        $html = (string) $message->getHtmlBody();

        $this->assertStringContainsString('CONFIRMAR RESERVA', $html);
        $this->assertStringContainsString(
            route('publico.citas.confirmar', ['token' => $token]),
            $html,
        );
        $this->assertStringContainsString(
            'Este enlace es de uso único y expira en 30 minutos.',
            $html,
        );
    }

    public function test_token_expirado_devuelve_410_y_cancela_la_reserva(): void
    {
        $response = $this->postJson('/api/v1/publico/citas', $this->payload(10));

        $token = $response->json('verificacion.token');
        $citaId = $response->json('data.id');

        Cita::whereKey($citaId)->update([
            'verificacion_expira_en' => now()->subMinute(),
        ]);

        $this->getJson('/api/v1/publico/citas/confirmar/'.$token)
            ->assertStatus(410);

        $this->assertDatabaseHas('citas', [
            'id' => $citaId,
            'estado' => Cita::ESTADO_CANCELADA,
            'verificacion_token' => null,
        ]);
    }

    public function test_telefono_no_puede_tener_mas_de_dos_reservas_activas(): void
    {
        $this->postJson('/api/v1/publico/citas', $this->payload(10))
            ->assertCreated();

        $this->postJson('/api/v1/publico/citas', $this->payload(11))
            ->assertCreated();

        $this->postJson('/api/v1/publico/citas', $this->payload(12))
            ->assertStatus(422)
            ->assertJsonValidationErrors('telefono');
    }

    public function test_comando_expira_reservas_pendientes(): void
    {
        $response = $this->postJson('/api/v1/publico/citas', $this->payload(10));

        $citaId = $response->json('data.id');

        Cita::whereKey($citaId)->update([
            'verificacion_expira_en' => now()->subMinute(),
        ]);

        $this->artisan('reservas:expirar')
            ->expectsOutput('Reservas expiradas: 1')
            ->assertSuccessful();

        $this->assertDatabaseHas('citas', [
            'id' => $citaId,
            'estado' => Cita::ESTADO_CANCELADA,
            'verificacion_token' => null,
        ]);
    }

    public function test_cliente_no_puede_cancelar_con_menos_de_dos_horas(): void
    {
        $rol = Rol::firstOrCreate([
            'nombre' => Rol::CLIENTE,
        ], [
            'descripcion' => 'Cliente',
        ]);

        $usuario = Usuario::create([
            'email' => 'cliente-cancelacion@test.com',
            'password' => Hash::make('secret123'),
            'rol_id' => $rol->id,
        ]);

        $cliente = Cliente::create([
            'usuario_id' => $usuario->id,
            'nombre' => 'Cliente Test',
            'telefono' => '78000002',
            'email' => 'cliente-cancelacion@test.com',
        ]);

        $inicio = now()->addHour();

        $cita = Cita::create([
            'cliente_id' => $cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $inicio,
            'fecha_hora_fin' => $inicio->copy()->addMinutes(30),
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);

        Sanctum::actingAs($usuario);

        $this->postJson('/api/v1/mis-citas/'.$cita->id.'/cancelar')
            ->assertStatus(422)
            ->assertJsonValidationErrors('cita');

        $this->assertDatabaseHas('citas', [
            'id' => $cita->id,
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);
    }

    public function test_mis_citas_no_expone_datos_internos_del_barbero(): void
    {
        $rol = Rol::firstOrCreate([
            'nombre' => Rol::CLIENTE,
        ], [
            'descripcion' => 'Cliente',
        ]);

        $usuario = Usuario::create([
            'email' => 'cliente-mis-citas@test.com',
            'password' => Hash::make('secret123'),
            'rol_id' => $rol->id,
        ]);

        $cliente = Cliente::create([
            'usuario_id' => $usuario->id,
            'nombre' => 'Cliente Mis Citas',
            'telefono' => '78000004',
            'email' => 'cliente-mis-citas@test.com',
        ]);

        $inicio = now()->addDays(2);
        Cita::create([
            'cliente_id' => $cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $inicio,
            'fecha_hora_fin' => $inicio->copy()->addMinutes(30),
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);

        Sanctum::actingAs($usuario);

        $data = $this->getJson('/api/v1/mis-citas')
            ->assertOk()
            ->json('data.0');

        $this->assertArrayNotHasKey('cliente', $data);

        foreach (['usuario_id', 'telefono', 'comision_base', 'fecha_ingreso'] as $campo) {
            $this->assertArrayNotHasKey($campo, $data['empleado']);
        }

        $this->assertArrayNotHasKey('porcentaje_comision', $data['servicio']);
    }

    public function test_no_permite_reservar_los_domingos(): void
    {
        $domingo = now()->startOfWeek()->addDays(6);

        if (! $domingo->isAfter(today())) {
            $domingo->addWeek();
        }

        $this->postJson('/api/v1/publico/citas', [
            ...$this->payload(10),
            'fecha_hora_inicio' => $domingo->setTime(10, 0)->format('Y-m-d H:i:s'),
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('fecha_hora_inicio');
    }

    private function fechaHabil(int $dias = 1): Carbon
    {
        $fecha = now()->startOfDay()->addDays($dias);

        while ($fecha->isSunday()) {
            $fecha->addDay();
        }

        return $fecha;
    }

    private function payload(int $hora): array
    {
        $inicio = $this->fechaHabil(2)->setTime($hora, 0)->format('Y-m-d H:i:s');

        return [
            'nombre' => 'Cliente Publico',
            'telefono' => '78000003',
            'email' => 'cliente-publico@test.com',
            'consentimiento' => true,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $inicio,
        ];
    }
}
