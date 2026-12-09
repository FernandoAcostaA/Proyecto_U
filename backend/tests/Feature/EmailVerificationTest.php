<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\Usuario;
use App\Notifications\VerificarEmailNotification;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Notifications\SendQueuedNotifications;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\URL;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EmailVerificationTest extends TestCase
{
    use DatabaseTransactions;

    public function test_cliente_no_verificado_no_puede_ver_sus_citas(): void
    {
        $usuario = $this->cliente(false);

        Sanctum::actingAs($usuario);

        $this->getJson('/api/v1/mis-citas')->assertForbidden();
    }

    public function test_cliente_verificado_puede_ver_sus_citas(): void
    {
        $usuario = $this->cliente(true);

        Sanctum::actingAs($usuario);

        $this->getJson('/api/v1/mis-citas')->assertOk();
    }

    public function test_enlace_firmado_marca_el_correo_como_verificado(): void
    {
        $usuario = $this->cliente(false);

        $url = URL::temporarySignedRoute('verification.verify', now()->addHour(), [
            'id' => $usuario->id,
            'hash' => sha1($usuario->email),
        ]);

        $this->get($url)->assertRedirect();

        $this->assertTrue($usuario->fresh()->hasVerifiedEmail());
    }

    public function test_reenvio_de_verificacion_envia_la_notificacion(): void
    {
        Notification::fake();

        $usuario = $this->cliente(false);

        Sanctum::actingAs($usuario);

        $this->postJson('/api/v1/auth/email/verification-notification')
            ->assertOk()
            ->assertJsonPath('message', 'Te enviamos un nuevo enlace de verificacion.');

        Notification::assertSentTo($usuario, VerificarEmailNotification::class);
    }

    public function test_reenvio_encola_la_notificacion_sin_errores(): void
    {
        Queue::fake();

        $usuario = $this->cliente(false);

        Sanctum::actingAs($usuario);

        $this->postJson('/api/v1/auth/email/verification-notification')
            ->assertOk()
            ->assertJsonPath('message', 'Te enviamos un nuevo enlace de verificacion.');

        Queue::assertPushed(SendQueuedNotifications::class);
    }

    private function cliente(bool $verificado): Usuario
    {
        $rol = Rol::firstOrCreate([
            'nombre' => Rol::CLIENTE,
        ], [
            'descripcion' => 'Cliente',
        ]);

        return Usuario::create([
            'email' => 'verificacion-'.uniqid().'@test.com',
            'password' => bcrypt('secret123'),
            'rol_id' => $rol->id,
            'email_verified_at' => $verificado ? now() : null,
        ]);
    }
}
