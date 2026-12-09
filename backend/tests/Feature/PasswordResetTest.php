<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\Usuario;
use App\Notifications\RestablecerPasswordNotification;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use DatabaseTransactions;

    public function test_solicitud_envia_enlace_y_permite_restablecer_password(): void
    {
        Notification::fake();

        $usuario = $this->cliente();
        $usuario->createToken('test');

        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => $usuario->email,
        ])->assertOk();

        $notificacion = Notification::sent($usuario, RestablecerPasswordNotification::class)->first();

        $this->assertNotNull($notificacion);

        $this->postJson('/api/v1/auth/reset-password', [
            'email' => $usuario->email,
            'token' => $notificacion->token,
            'password' => 'nueva-clave-123',
            'password_confirmation' => 'nueva-clave-123',
        ])->assertOk();

        $usuario->refresh();

        $this->assertTrue(Hash::check('nueva-clave-123', $usuario->password));
        $this->assertTrue($usuario->hasVerifiedEmail());
        $this->assertSame(0, $usuario->tokens()->count());
    }

    public function test_solicitud_con_correo_desconocido_no_revela_si_existe(): void
    {
        Notification::fake();

        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'no-existe@test.com',
        ])->assertOk()
            ->assertJsonPath(
                'message',
                'Si el correo esta registrado, te enviamos un enlace para restablecer la contrasena.'
            );

        Notification::assertNothingSent();
    }

    public function test_token_invalido_devuelve_422(): void
    {
        Notification::fake();

        $usuario = $this->cliente();

        $this->postJson('/api/v1/auth/reset-password', [
            'email' => $usuario->email,
            'token' => 'token-invalido',
            'password' => 'nueva-clave-123',
            'password_confirmation' => 'nueva-clave-123',
        ])->assertStatus(422)
            ->assertJsonValidationErrors('email');
    }

    public function test_reset_con_correo_desconocido_no_revela_si_existe(): void
    {
        Notification::fake();

        $this->postJson('/api/v1/auth/reset-password', [
            'email' => 'no-existe@test.com',
            'token' => 'token-invalido',
            'password' => 'nueva-clave-123',
            'password_confirmation' => 'nueva-clave-123',
        ])->assertStatus(422)
            ->assertJsonPath(
                'errors.email.0',
                'El enlace de restablecimiento no es valido o expiro.'
            );
    }

    private function cliente(): Usuario
    {
        $rol = Rol::firstOrCreate([
            'nombre' => Rol::CLIENTE,
        ], [
            'descripcion' => 'Cliente',
        ]);

        return Usuario::create([
            'email' => 'reset-'.uniqid().'@test.com',
            'password' => bcrypt('secret123'),
            'rol_id' => $rol->id,
        ]);
    }
}
