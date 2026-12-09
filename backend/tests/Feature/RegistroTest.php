<?php

namespace Tests\Feature;

use App\Models\Cliente;
use App\Models\Rol;
use App\Models\Usuario;
use App\Notifications\VerificarEmailNotification;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class RegistroTest extends TestCase
{
    use DatabaseTransactions;

    private string $telefono = '78001111';

    public function test_registro_exitoso_crea_cliente_y_permite_login(): void
    {
        Notification::fake();

        $rol = Rol::firstOrCreate([
            'nombre' => Rol::CLIENTE,
        ], [
            'descripcion' => 'Cliente',
        ]);

        $datos = [
            'nombre' => 'Cliente Nuevo',
            'telefono' => $this->telefono,
            'email' => 'cliente-nuevo@test.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'consentimiento' => true,
        ];

        $this->postJson('/api/v1/auth/register', $datos)
            ->assertCreated()
            ->assertJsonPath('usuario.rol', Rol::CLIENTE)
            ->assertJsonPath('cliente.nombre', 'Cliente Nuevo')
            ->assertJsonPath('cliente.telefono', $this->telefono)
            ->assertJsonPath('cliente.email', 'cliente-nuevo@test.com')
            ->assertJsonPath('cliente.consentimiento_aceptado', true);

        $cliente = Cliente::where('telefono', $this->telefono)->firstOrFail();

        $usuario = Usuario::where('email', 'cliente-nuevo@test.com')->firstOrFail();

        $this->assertSame($rol->id, $usuario->rol_id);
        $this->assertSame($usuario->id, $cliente->usuario_id);
        $this->assertFalse($usuario->hasVerifiedEmail());

        Notification::assertSentTo($usuario, VerificarEmailNotification::class);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'cliente-nuevo@test.com',
            'password' => 'secret123',
        ])->assertOk()
            ->assertJsonPath('usuario.rol', Rol::CLIENTE)
            ->assertJsonPath('usuario.email', 'cliente-nuevo@test.com');
    }

    public function test_telefono_duplicado_devuelve_422(): void
    {
        Rol::firstOrCreate([
            'nombre' => Rol::CLIENTE,
        ], [
            'descripcion' => 'Cliente',
        ]);

        $cliente = Cliente::create([
            'nombre' => 'Cliente Original',
            'telefono' => $this->telefono,
            'email' => 'cliente-original@test.com',
        ]);

        $usuario = Usuario::create([
            'email' => 'cliente-original@test.com',
            'password' => bcrypt('secret123'),
            'rol_id' => Rol::where('nombre', Rol::CLIENTE)->firstOrFail()->id,
        ]);

        $cliente->update(['usuario_id' => $usuario->id]);

        $this->postJson('/api/v1/auth/register', [
            'nombre' => 'Cliente Nuevo',
            'telefono' => $this->telefono,
            'email' => 'cliente-nuevo@test.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'consentimiento' => true,
        ])->assertStatus(422)
            ->assertJsonValidationErrors('telefono');
    }

    public function test_registro_reclama_cliente_existente_por_telefono(): void
    {
        Notification::fake();

        Rol::firstOrCreate([
            'nombre' => Rol::CLIENTE,
        ], [
            'descripcion' => 'Cliente',
        ]);

        $cliente = Cliente::create([
            'nombre' => 'Cliente Publico',
            'telefono' => $this->telefono,
            'email' => 'cliente-publico@test.com',
        ]);

        $this->postJson('/api/v1/auth/register', [
            'nombre' => 'Cliente Reclamado',
            'telefono' => $this->telefono,
            'email' => 'cliente-reclamado@test.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'consentimiento' => true,
        ])->assertCreated()
            ->assertJsonPath('cliente.id', $cliente->id)
            ->assertJsonPath('cliente.email', 'cliente-reclamado@test.com');

        $cliente->refresh();
        $usuario = Usuario::where('email', 'cliente-reclamado@test.com')->firstOrFail();

        $this->assertSame($usuario->id, $cliente->usuario_id);
        $this->assertSame('Cliente Reclamado', $cliente->nombre);
        $this->assertDatabaseCount('clientes', 1);
        Notification::assertSentTo($usuario, VerificarEmailNotification::class);
    }

    public function test_registro_reclama_cliente_existente_por_email(): void
    {
        Notification::fake();

        Rol::firstOrCreate([
            'nombre' => Rol::CLIENTE,
        ], [
            'descripcion' => 'Cliente',
        ]);

        $cliente = Cliente::create([
            'nombre' => 'Cliente Email',
            'telefono' => '79990000',
            'email' => 'cliente-email@test.com',
        ]);

        $this->postJson('/api/v1/auth/register', [
            'nombre' => 'Cliente Email',
            'telefono' => $this->telefono,
            'email' => 'cliente-email@test.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'consentimiento' => true,
        ])->assertCreated()
            ->assertJsonPath('cliente.id', $cliente->id)
            ->assertJsonPath('cliente.telefono', $this->telefono);

        $this->assertSame($this->telefono, $cliente->fresh()->telefono);
        $this->assertDatabaseCount('clientes', 1);
    }

    public function test_registro_rechaza_honeypot(): void
    {
        Notification::fake();

        $this->postJson('/api/v1/auth/register', [
            'nombre' => 'Cliente Bot',
            'telefono' => $this->telefono,
            'email' => 'cliente-bot@test.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'consentimiento' => true,
            'website' => 'https://spam.example.com',
        ])->assertStatus(422)
            ->assertJsonValidationErrors('website');

        $this->assertDatabaseMissing('usuarios', ['email' => 'cliente-bot@test.com']);
    }
}
