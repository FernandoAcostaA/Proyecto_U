<?php

namespace Tests\Feature;

use App\Models\Cita;
use App\Models\Cliente;
use App\Models\Recordatorio;
use App\Models\Usuario;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Mail\Transport\ArrayTransport;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Symfony\Component\Mime\Email;
use Tests\TestCase;

class NotificacionTest extends TestCase
{
    use DatabaseTransactions;
    use InteractuaConAgenda;

    protected function setUp(): void
    {
        parent::setUp();

        $this->prepararAgenda();
        Sanctum::actingAs($this->admin);
    }

    public function test_cita_pendiente_genera_confirmacion_y_el_recordatorio_solo_al_confirmarla(): void
    {
        $response = $this->postJson('/api/v1/citas', $this->payload())
            ->assertCreated();

        $citaId = $response->json('data.id');

        $this->assertDatabaseMissing('recordatorios', [
            'cita_id' => $citaId,
            'tipo' => Recordatorio::TIPO_RECORDATORIO,
        ]);

        $this->patchJson("/api/v1/citas/{$citaId}/estado", [
            'estado' => Cita::ESTADO_CONFIRMADA,
        ])->assertOk();

        $this->assertDatabaseHas('recordatorios', [
            'cita_id' => $citaId,
            'tipo' => Recordatorio::TIPO_RECORDATORIO,
        ]);

        $this->artisan('notificaciones:procesar')->assertSuccessful();

        $confirmacion = Recordatorio::where('cita_id', $citaId)
            ->where('tipo', Recordatorio::TIPO_CONFIRMACION)
            ->firstOrFail();

        $this->assertSame(Recordatorio::CANAL_WHATSAPP, $confirmacion->canal);
        $this->assertSame('78002802', $confirmacion->destino);
        $this->assertSame(Recordatorio::ESTADO_ENVIADO, $confirmacion->estado);
        $this->assertSame('simulado', $confirmacion->proveedor);

        $recordatorio = Recordatorio::where('cita_id', $citaId)
            ->where('tipo', Recordatorio::TIPO_RECORDATORIO)
            ->firstOrFail();

        $this->assertSame(Recordatorio::CANAL_EMAIL, $recordatorio->canal);
        $this->assertSame('cliente-agenda@test.com', $recordatorio->destino);
        $this->assertNotNull($recordatorio->respuesta_token);
        $this->assertSame(Recordatorio::ESTADO_ENVIADO, $recordatorio->estado);
        $this->assertSame('array', $recordatorio->proveedor);
        $this->assertStringContainsString('/confirmar', $recordatorio->mensaje);
        $this->assertStringContainsString('/cancelar', $recordatorio->mensaje);
        $this->assertStringContainsString('Te esperamos en Blackhound', $recordatorio->mensaje);
        $this->assertStringContainsString(
            $recordatorio->cita->fecha_hora_inicio->format('d/m/Y'),
            $recordatorio->mensaje,
        );
        $this->assertStringContainsString(
            $recordatorio->cita->fecha_hora_inicio->format('H:i'),
            $recordatorio->mensaje,
        );
    }

    public function test_recordatorio_en_email_incluye_fecha_hora_botones_y_te_esperamos(): void
    {
        $citaId = $this->postJson('/api/v1/citas', $this->payload())->json('data.id');

        $this->patchJson("/api/v1/citas/{$citaId}/estado", [
            'estado' => Cita::ESTADO_CONFIRMADA,
        ])->assertOk();

        $recordatorio = Recordatorio::where('cita_id', $citaId)
            ->where('tipo', Recordatorio::TIPO_RECORDATORIO)
            ->firstOrFail();

        $this->artisan('notificaciones:procesar')->assertSuccessful();

        $transport = Mail::getSymfonyTransport();
        $this->assertInstanceOf(ArrayTransport::class, $transport);

        $mensaje = $transport->messages()->last()->getOriginalMessage();
        $this->assertInstanceOf(Email::class, $mensaje);

        $html = (string) $mensaje->getHtmlBody();
        $confirmar = route('publico.citas.notificacion.responder', [
            'token' => $recordatorio->respuesta_token,
            'accion' => Recordatorio::RESPUESTA_CONFIRMAR,
        ]);
        $cancelar = route('publico.citas.notificacion.responder', [
            'token' => $recordatorio->respuesta_token,
            'accion' => Recordatorio::RESPUESTA_CANCELAR,
        ]);

        $this->assertStringContainsString('ACEPTAR CITA', $html);
        $this->assertStringContainsString('CANCELAR CITA', $html);
        $this->assertStringContainsString($confirmar, $html);
        $this->assertStringContainsString($cancelar, $html);
        $this->assertStringContainsString('Te esperamos en Blackhound', $html);
        $this->assertStringContainsString($recordatorio->cita->fecha_hora_inicio->format('d/m/Y'), $html);
        $this->assertStringContainsString($recordatorio->cita->fecha_hora_inicio->format('H:i'), $html);
    }

    public function test_confirmacion_usa_whatsapp_business_cloud_cuando_esta_configurado(): void
    {
        config([
            'blackhound.whatsapp.driver' => 'cloud',
            'blackhound.whatsapp.token' => 'test-token',
            'blackhound.whatsapp.phone_number_id' => '123456789',
            'blackhound.whatsapp.api_version' => 'v23.0',
            'blackhound.whatsapp.default_country_code' => '591',
        ]);

        Http::fake([
            'graph.facebook.com/*' => Http::response([
                'messages' => [['id' => 'wamid.test']],
            ]),
        ]);

        $citaId = $this->postJson('/api/v1/citas', $this->payload())
            ->assertCreated()
            ->json('data.id');

        $this->artisan('notificaciones:procesar')->assertSuccessful();

        Http::assertSent(function ($request) {
            return $request->url() === 'https://graph.facebook.com/v23.0/123456789/messages'
                && $request->hasHeader('Authorization', 'Bearer test-token')
                && $request['messaging_product'] === 'whatsapp'
                && $request['to'] === '59178002802'
                && $request['type'] === 'text'
                && str_contains($request['text']['body'], 'confirmada');
        });

        $confirmacion = Recordatorio::where('cita_id', $citaId)
            ->where('tipo', Recordatorio::TIPO_CONFIRMACION)
            ->firstOrFail();

        $this->assertSame(Recordatorio::CANAL_WHATSAPP, $confirmacion->canal);
        $this->assertSame('whatsapp_business', $confirmacion->proveedor);
        $this->assertSame('wamid.test', $confirmacion->id_externo);
        $this->assertSame(Recordatorio::ESTADO_ENVIADO, $confirmacion->estado);
    }

    public function test_cliente_sin_email_recibe_notificacion_por_whatsapp(): void
    {
        $cliente = Cliente::create([
            'nombre' => 'Cliente Sin Email',
            'telefono' => '78009999',
        ]);

        $response = $this->postJson('/api/v1/citas', $this->payload([
            'cliente_id' => $cliente->id,
        ]))->assertCreated();

        $this->artisan('notificaciones:procesar')->assertSuccessful();

        $notificacion = Recordatorio::where('cita_id', $response->json('data.id'))
            ->where('tipo', Recordatorio::TIPO_CONFIRMACION)
            ->firstOrFail();

        $this->assertSame(Recordatorio::CANAL_WHATSAPP, $notificacion->canal);
        $this->assertSame('78009999', $notificacion->destino);
        $this->assertSame('simulado', $notificacion->proveedor);
        $this->assertSame(Recordatorio::ESTADO_ENVIADO, $notificacion->estado);
    }

    public function test_cliente_confirma_desde_el_recordatorio(): void
    {
        $citaId = $this->postJson('/api/v1/citas', $this->payload())->json('data.id');

        $this->patchJson("/api/v1/citas/{$citaId}/estado", [
            'estado' => Cita::ESTADO_CONFIRMADA,
        ])->assertOk();

        $recordatorio = Recordatorio::where('cita_id', $citaId)
            ->where('tipo', Recordatorio::TIPO_RECORDATORIO)
            ->firstOrFail();

        $publica = $this->getJson('/api/v1/publico/citas/notificacion/'.$recordatorio->respuesta_token)
            ->assertOk();

        $this->assertArrayNotHasKey('cliente', $publica->json('cita'));
        $this->assertArrayNotHasKey('telefono', $publica->json('cita.empleado'));

        $this->getJson('/api/v1/publico/citas/notificacion/'.$recordatorio->respuesta_token.'/confirmar')
            ->assertOk()
            ->assertJsonPath('data.estado', Cita::ESTADO_CONFIRMADA);

        $this->assertDatabaseHas('citas', [
            'id' => $citaId,
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);

        $this->assertDatabaseHas('recordatorios', [
            'id' => $recordatorio->id,
            'respuesta' => Recordatorio::RESPUESTA_CONFIRMAR,
        ]);

        $this->getJson('/api/v1/publico/citas/notificacion/'.$recordatorio->respuesta_token.'/confirmar')
            ->assertStatus(422);
    }

    public function test_cliente_cancela_desde_el_recordatorio(): void
    {
        $citaId = $this->postJson('/api/v1/citas', $this->payload())->json('data.id');

        $this->patchJson("/api/v1/citas/{$citaId}/estado", [
            'estado' => Cita::ESTADO_CONFIRMADA,
        ])->assertOk();

        $recordatorio = Recordatorio::where('cita_id', $citaId)
            ->where('tipo', Recordatorio::TIPO_RECORDATORIO)
            ->firstOrFail();

        $this->getJson('/api/v1/publico/citas/notificacion/'.$recordatorio->respuesta_token.'/cancelar')
            ->assertOk()
            ->assertJsonPath('data.estado', Cita::ESTADO_CANCELADA);

        $this->assertDatabaseHas('citas', [
            'id' => $citaId,
            'estado' => Cita::ESTADO_CANCELADA,
        ]);

        $this->assertDatabaseHas('recordatorios', [
            'id' => $recordatorio->id,
            'respuesta' => Recordatorio::RESPUESTA_CANCELAR,
        ]);

        $this->assertDatabaseHas('notifications', [
            'notifiable_type' => Usuario::class,
            'notifiable_id' => $this->admin->id,
        ]);
    }

    public function test_historial_de_notificaciones_expone_estado_y_costo(): void
    {
        $this->postJson('/api/v1/citas', $this->payload())->assertCreated();
        $this->artisan('notificaciones:procesar')->assertSuccessful();

        $this->getJson('/api/v1/notificaciones')
            ->assertOk()
            ->assertJsonStructure([
                'data' => [
                    '*' => [
                        'id',
                        'cita_id',
                        'tipo',
                        'canal',
                        'destino',
                        'estado',
                        'proveedor',
                        'costo_estimado',
                        'fecha_envio_programada',
                        'fecha_envio_real',
                    ],
                ],
            ])
            ->assertJsonFragment([
                'tipo' => Recordatorio::TIPO_CONFIRMACION,
                'estado' => Recordatorio::ESTADO_ENVIADO,
            ]);
    }

    public function test_recordatorio_de_una_cita_no_confirmada_se_cancela_sin_enviarse(): void
    {
        $inicio = $this->fechaHabil(3)->setTime(10, 0);

        $cita = Cita::create([
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $inicio,
            'fecha_hora_fin' => $inicio->copy()->addMinutes(30),
            'estado' => Cita::ESTADO_PENDIENTE,
        ]);

        $recordatorio = Recordatorio::create([
            'cita_id' => $cita->id,
            'tipo' => Recordatorio::TIPO_RECORDATORIO,
            'canal' => Recordatorio::CANAL_EMAIL,
            'destino' => $this->cliente->email,
            'fecha_envio_programada' => now()->subMinute(),
            'estado' => Recordatorio::ESTADO_PENDIENTE,
            'respuesta_token' => Str::random(64),
        ]);

        $this->artisan('notificaciones:procesar')->assertSuccessful();

        $this->assertDatabaseHas('recordatorios', [
            'id' => $recordatorio->id,
            'estado' => Recordatorio::ESTADO_CANCELADO,
            'error' => 'La cita aun no esta confirmada.',
        ]);
    }

    public function test_recordatorio_de_una_cita_pasada_se_cancela_sin_enviarse(): void
    {
        $inicio = now()->subDay()->setTime(10, 0);

        $cita = Cita::create([
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $inicio,
            'fecha_hora_fin' => $inicio->copy()->addMinutes(30),
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);

        $recordatorio = Recordatorio::create([
            'cita_id' => $cita->id,
            'tipo' => Recordatorio::TIPO_RECORDATORIO,
            'canal' => Recordatorio::CANAL_EMAIL,
            'destino' => $this->cliente->email,
            'fecha_envio_programada' => now()->subMinute(),
            'estado' => Recordatorio::ESTADO_PENDIENTE,
            'respuesta_token' => Str::random(64),
        ]);

        $this->artisan('notificaciones:procesar')->assertSuccessful();

        $this->assertDatabaseHas('recordatorios', [
            'id' => $recordatorio->id,
            'estado' => Recordatorio::ESTADO_CANCELADO,
        ]);
    }

    public function test_verificacion_de_una_reserva_expirada_se_cancela_sin_enviarse(): void
    {
        $inicio = now()->addDay()->setTime(10, 0);

        $cita = Cita::create([
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $inicio,
            'fecha_hora_fin' => $inicio->copy()->addMinutes(30),
            'estado' => Cita::ESTADO_PENDIENTE_VERIFICACION,
            'verificacion_expira_en' => now()->subMinute(),
        ]);

        $recordatorio = Recordatorio::create([
            'cita_id' => $cita->id,
            'tipo' => Recordatorio::TIPO_VERIFICACION,
            'canal' => Recordatorio::CANAL_EMAIL,
            'destino' => $this->cliente->email,
            'fecha_envio_programada' => now()->subMinute(),
            'estado' => Recordatorio::ESTADO_PENDIENTE,
        ]);

        $this->artisan('notificaciones:procesar')->assertSuccessful();

        $this->assertDatabaseHas('recordatorios', [
            'id' => $recordatorio->id,
            'estado' => Recordatorio::ESTADO_CANCELADO,
        ]);
    }

    public function test_scheduler_procesa_notificaciones_pendientes(): void
    {
        $eventos = collect(app(Schedule::class)->events())
            ->map(fn ($event) => (string) $event->command)
            ->implode("\n");

        $this->assertStringContainsString('notificaciones:procesar', $eventos);
    }

    public function test_un_fallo_de_envio_se_reintenta_antes_de_marcarlo_como_error(): void
    {
        config([
            'blackhound.whatsapp.driver' => 'cloud',
            'blackhound.whatsapp.token' => 'test-token',
            'blackhound.whatsapp.phone_number_id' => '123456789',
            'blackhound.notificacion_intentos_max' => 2,
            'blackhound.notificacion_reintento_minutos' => 5,
        ]);

        Http::fake([
            'graph.facebook.com/*' => Http::response(['error' => 'temporal'], 500),
        ]);

        $inicio = $this->fechaHabil(3)->setTime(10, 0);

        $cita = Cita::create([
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $inicio,
            'fecha_hora_fin' => $inicio->copy()->addMinutes(30),
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);

        $recordatorio = Recordatorio::create([
            'cita_id' => $cita->id,
            'tipo' => Recordatorio::TIPO_RECORDATORIO,
            'canal' => Recordatorio::CANAL_WHATSAPP,
            'destino' => $this->cliente->telefono,
            'fecha_envio_programada' => now()->subMinute(),
            'estado' => Recordatorio::ESTADO_PENDIENTE,
            'respuesta_token' => Str::random(64),
        ]);

        $this->artisan('notificaciones:procesar')->assertSuccessful();

        $recordatorio->refresh();

        $this->assertSame(Recordatorio::ESTADO_PENDIENTE, $recordatorio->estado);
        $this->assertSame(1, $recordatorio->intentos);
        $this->assertNotNull($recordatorio->error);
        $this->assertTrue($recordatorio->fecha_envio_programada->isFuture());

        $recordatorio->update([
            'intentos' => 2,
            'fecha_envio_programada' => now()->subMinute(),
        ]);

        $this->artisan('notificaciones:procesar')->assertSuccessful();

        $recordatorio->refresh();

        $this->assertSame(Recordatorio::ESTADO_ERROR, $recordatorio->estado);
        $this->assertSame(3, $recordatorio->intentos);
    }

    private function payload(array $overrides = []): array
    {
        return [
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => $this->fechaHabil(3)->setTime(10, 0)->format('Y-m-d H:i:s'),
            ...$overrides,
        ];
    }
}
