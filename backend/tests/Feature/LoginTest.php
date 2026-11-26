<?php

namespace Tests\Feature;

use App\Models\Empleado;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class LoginTest extends TestCase
{
    use DatabaseTransactions;

    private string $email = 'cliente-login@test.com';

    protected function setUp(): void
    {
        parent::setUp();

        Rol::firstOrCreate([
            'nombre' => Rol::CLIENTE,
        ], [
            'descripcion' => 'Cliente',
        ]);

        Usuario::create([
            'email' => $this->email,
            'password' => Hash::make('secret123'),
            'rol_id' => Rol::where('nombre', Rol::CLIENTE)->firstOrFail()->id,
        ]);
    }

    public function test_login_exitoso_devuelve_token(): void
    {
        $this->postJson('/api/v1/auth/login', [
            'email' => $this->email,
            'password' => 'secret123',
        ])->assertOk()
            ->assertJsonPath('usuario.rol', Rol::CLIENTE)
            ->assertJsonPath('usuario.email', $this->email);
    }

    public function test_login_con_credenciales_invalidas_devuelve_401(): void
    {
        $this->postJson('/api/v1/auth/login', [
            'email' => $this->email,
            'password' => 'incorrecta',
        ])->assertStatus(401);
    }

    public function test_barbero_inactivo_no_puede_iniciar_sesion(): void
    {
        $rol = Rol::firstOrCreate([
            'nombre' => Rol::TRABAJADOR,
        ], [
            'descripcion' => 'Barbero',
        ]);

        $usuario = Usuario::create([
            'email' => 'barbero-inactivo@test.com',
            'password' => Hash::make('secret123'),
            'rol_id' => $rol->id,
        ]);

        Empleado::create([
            'usuario_id' => $usuario->id,
            'nombre' => 'Barbero Inactivo',
            'fecha_ingreso' => now()->subMonth()->toDateString(),
            'activo' => false,
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => $usuario->email,
            'password' => 'secret123',
        ])->assertStatus(401);

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }
}
