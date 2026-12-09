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
            ->assertJsonPath('data.estado', Cita::ESTADO_PENDIENTE_VERIFICACION)
            ->assertJsonMissingPath('verificacion');

        $data = $response->json('data');
        $this->assertArrayNotHasKey('cliente', $data);

        foreach (['usuario_id', 'telefono', 'comision_base', 'fecha_ingreso'] as $campo) {
            $this->assertArrayNotHasKey($campo, $data['empleado']);
        }

        $this->assertArrayNotHasKey('porcentaje_comision', $data['servicio']);

        $token = Cita::findOrFail($response->json('data.id'))->verificacion_token;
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

    public function test_confirmacion_genera_enlace_para_crear_cuenta(): void
    {
        $response = $this->postJson('/api/v1/publico/citas', $this->payload(10));

        $token = Cita::findOrFail($response->json('data.id'))->verificacion_token;

        $this->get('/api/v1/publico/citas/confirmar/'.$token)
            ->assertRedirect();

        $cita = Cita::where('verificacion_token', $token)->firstOrFail();

        $this->assertNotNull($cita->cuenta_token);
        $this->assertNotNull($cita->cuenta_token_expira_en);

        $response = $this->get('/api/v1/publico/citas/confirmar/'.$token)
            ->assertRedirect();

        $location = (string) $response->headers->get('Location');
        parse_str((string) parse_url($location, PHP_URL_QUERY), $query);

        $this->assertSame($cita->cuenta_token, $query['cuenta_token'] ?? null);
    }

    public function test_crear_cuenta_desde_confirmacion_vincula_cliente_y_permite_login(): void
    {
        $response = $this->postJson('/api/v1/publico/citas', $this->payload(10));

        $token = Cita::findOrFail($response->json('data.id'))->verificacion_token;

        $this->get('/api/v1/publico/citas/confirmar/'.$token)
            ->assertRedirect();

        $cita = Cita::where('verificacion_token', $token)->firstOrFail();
        $cuentaToken = $cita->cuenta_token;

        $this->getJson('/api/v1/publico/citas/cuenta/'.$cuentaToken)
            ->assertOk()
            ->assertJsonPath('data.email', 'cliente-publico@test.com')
            ->assertJsonPath('data.puede_crear', true);

        $this->postJson('/api/v1/publico/citas/cuenta/'.$cuentaToken, [
            'password' => 'nuevaClave123',
            'password_confirmation' => 'nuevaClave123',
        ])->assertCreated();

        $usuario = Usuario::where('email', 'cliente-publico@test.com')->firstOrFail();

        $this->assertTrue($usuario->isCliente());
        $this->assertDatabaseHas('clientes', [
            'id' => $cita->cliente_id,
            'usuario_id' => $usuario->id,
        ]);
        $this->assertDatabaseHas('citas', [
            'id' => $cita->id,
            'cuenta_token' => null,
            'cuenta_token_expira_en' => null,
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'cliente-publico@test.com',
            'password' => 'nuevaClave123',
        ])
            ->assertOk()
            ->assertJsonStructure(['token', 'usuario']);
    }

    public function test_confirmacion_vincula_cliente_existente_sin_generar_token(): void
    {
        $rol = Rol::firstOrCreate([
            'nombre' => Rol::CLIENTE,
        ], [
            'descripcion' => 'Cliente',
        ]);

        $usuario = Usuario::create([
            'email' => 'cliente-publico@test.com',
            'password' => Hash::make('secret123'),
            'rol_id' => $rol->id,
        ]);

        $response = $this->postJson('/api/v1/publico/citas', $this->payload(10));

        $token = Cita::findOrFail($response->json('data.id'))->verificacion_token;

        $this->getJson('/api/v1/publico/citas/confirmar/'.$token)
            ->assertOk();

        $cita = Cita::where('verificacion_token', $token)->firstOrFail();

        $this->assertNull($cita->cuenta_token);
        $this->assertNull($cita->cuenta_token_expira_en);
        $this->assertDatabaseHas('clientes', [
            'id' => $cita->cliente_id,
            'usuario_id' => $usuario->id,
        ]);
    }

    public function test_reserva_sin_email_no_genera_cuenta_token(): void
    {
        $response = $this->postJson('/api/v1/publico/citas', [
            ...$this->payload(10),
            'email' => null,
        ]);

        $token = Cita::findOrFail($response->json('data.id'))->verificacion_token;

        $this->getJson('/api/v1/publico/citas/confirmar/'.$token)
            ->assertOk();

        $cita = Cita::where('verificacion_token', $token)->firstOrFail();

        $this->assertNull($cita->cuenta_token);
        $this->assertNull($cita->cuenta_token_expira_en);
    }

    public function test_cuenta_token_expirado_devuelve_410(): void
    {
        $response = $this->postJson('/api/v1/publico/citas', $this->payload(10));

        $token = Cita::findOrFail($response->json('data.id'))->verificacion_token;

        $this->getJson('/api/v1/publico/citas/confirmar/'.$token)
            ->assertOk();

        $cita = Cita::where('verificacion_token', $token)->firstOrFail();

        Cita::whereKey($cita->id)->update([
            'cuenta_token_expira_en' => now()->subMinute(),
        ]);

        $this->getJson('/api/v1/publico/citas/cuenta/'.$cita->cuenta_token)
            ->assertStatus(410);
    }

    public function test_confirmacion_envia_whatsapp_con_prefijo_boliviano(): void
    {
        Queue::fake();

        $response = $this->postJson('/api/v1/publico/citas', [
            ...$this->payload(10),
            'telefono' => '+591 78138207',
        ])->assertCreated();

        $token = Cita::findOrFail($response->json('data.id'))->verificacion_token;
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

        $token = Cita::findOrFail($response->json('data.id'))->verificacion_token;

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
        Queue::fake();

        $response = $this->postJson('/api/v1/publico/citas', $this->payload(10))
            ->assertCreated();

        $token = Cita::findOrFail($response->json('data.id'))->verificacion_token;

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

        $this->assertDatabaseHas('recordatorios', [
            'cita_id' => $response->json('data.id'),
            'tipo' => Recordatorio::TIPO_VERIFICACION,
            'estado' => Recordatorio::ESTADO_ENVIADO,
            'proveedor' => 'array',
        ]);

        Queue::assertNothingPushed();
    }

    public function test_token_expirado_devuelve_410_y_cancela_la_reserva(): void
    {
        $response = $this->postJson('/api/v1/publico/citas', $this->payload(10));

        $token = Cita::findOrFail($response->json('data.id'))->verificacion_token;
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

    public function test_telefono_no_puede_tener_mas_de_una_reserva_activa(): void
    {
        $this->postJson('/api/v1/publico/citas', [
            ...$this->payload(10),
            'email' => null,
        ])->assertCreated();

        $this->postJson('/api/v1/publico/citas', [
            ...$this->payload(11),
            'email' => null,
        ])->assertStatus(422)
            ->assertJsonValidationErrors('telefono')
            ->assertJsonPath(
                'errors.telefono.0',
                'Ya existe una reserva activa con este telefono. Cancelala o espera a que se complete antes de reservar nuevamente.',
            );
    }

    public function test_email_no_puede_tener_mas_de_una_reserva_activa(): void
    {
        $clienteConReserva = Cliente::create([
            'nombre' => 'Cliente Email Activo',
            'telefono' => '78000005',
            'email' => 'correo-compartido@test.com',
        ]);

        $inicio = $this->fechaHabil(2)->setTime(9, 0);

        Cita::create([
            'cliente_id' => $clienteConReserva->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $inicio,
            'fecha_hora_fin' => $inicio->copy()->addMinutes(30),
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);

        Cliente::create([
            'nombre' => 'Cliente Email Duplicado',
            'telefono' => '78000006',
            'email' => 'correo-compartido@test.com',
        ]);

        $this->postJson('/api/v1/publico/citas', [
            ...$this->payload(11),
            'telefono' => '78000006',
            'email' => 'CORREO-COMPARTIDO@TEST.COM',
        ])->assertStatus(422)
            ->assertJsonValidationErrors('email')
            ->assertJsonPath(
                'errors.email.0',
                'Ya existe una reserva activa con este correo. Cancelala o espera a que se complete antes de reservar nuevamente.',
            );
    }

    public function test_reserva_cancelada_libera_el_contacto(): void
    {
        $response = $this->postJson('/api/v1/publico/citas', $this->payload(10))
            ->assertCreated();

        Cita::whereKey($response->json('data.id'))->update([
            'estado' => Cita::ESTADO_CANCELADA,
        ]);

        $this->postJson('/api/v1/publico/citas', $this->payload(11))
            ->assertCreated();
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
            'email_verified_at' => now(),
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
            'email_verified_at' => now(),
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

    public function test_reserva_publica_rechaza_honeypot(): void
    {
        $this->postJson('/api/v1/publico/citas', [
            ...$this->payload(10),
            'website' => 'https://spam.example.com',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('website');

        $this->assertDatabaseCount('citas', 0);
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
