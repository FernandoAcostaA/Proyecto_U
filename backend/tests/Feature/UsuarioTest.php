<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class UsuarioTest extends TestCase
{
    use DatabaseTransactions;
    use InteractuaConAgenda;

    protected function setUp(): void
    {
        parent::setUp();

        $this->prepararAgenda();
        Sanctum::actingAs($this->admin);
    }

    public function test_admin_puede_listar_y_ver_opciones_de_usuarios(): void
    {
        $this->getJson('/api/v1/usuarios')
            ->assertOk()
            ->assertJsonFragment(['email' => $this->admin->email]);

        $this->getJson('/api/v1/usuarios/opciones')
            ->assertOk()
            ->assertJsonFragment(['nombre' => Rol::ADMIN])
            ->assertJsonFragment(['id' => $this->empleado->id])
            ->assertJsonFragment(['id' => $this->cliente->id]);
    }

    public function test_admin_puede_crear_cuenta_de_barbero_y_el_barbero_puede_ingresar(): void
    {
        $rol = Rol::firstOrCreate([
            'nombre' => Rol::TRABAJADOR,
        ], [
            'descripcion' => 'Barbero',
        ]);

        $this->postJson('/api/v1/usuarios', [
            'email' => 'nuevo-barbero@test.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'rol_id' => $rol->id,
            'empleado_id' => $this->empleado->id,
        ])->assertCreated()
            ->assertJsonPath('data.email', 'nuevo-barbero@test.com')
            ->assertJsonPath('data.rol', Rol::TRABAJADOR)
            ->assertJsonPath('data.empleado.id', $this->empleado->id);

        $this->assertSame(
            Usuario::where('email', 'nuevo-barbero@test.com')->value('id'),
            $this->empleado->fresh()->usuario_id,
        );

        $this->postJson('/api/v1/auth/login', [
            'email' => 'nuevo-barbero@test.com',
            'password' => 'secret123',
        ])->assertOk()
            ->assertJsonPath('usuario.rol', Rol::TRABAJADOR)
            ->assertJsonPath('usuario.empleado.id', $this->empleado->id);
    }

    public function test_admin_puede_crear_cuenta_de_cliente(): void
    {
        $rol = Rol::firstOrCreate([
            'nombre' => Rol::CLIENTE,
        ], [
            'descripcion' => 'Cliente',
        ]);

        $this->postJson('/api/v1/usuarios', [
            'email' => 'nuevo-cliente@test.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'rol_id' => $rol->id,
            'cliente_id' => $this->cliente->id,
        ])->assertCreated()
            ->assertJsonPath('data.rol', Rol::CLIENTE)
            ->assertJsonPath('data.cliente.id', $this->cliente->id);

        $this->assertSame(
            Usuario::where('email', 'nuevo-cliente@test.com')->value('id'),
            $this->cliente->fresh()->usuario_id,
        );
    }

    public function test_no_se_puede_reutilizar_un_barbero_ya_vinculado(): void
    {
        $rol = Rol::firstOrCreate([
            'nombre' => Rol::TRABAJADOR,
        ], [
            'descripcion' => 'Barbero',
        ]);

        $usuario = Usuario::create([
            'email' => 'barbero-ocupado@test.com',
            'password' => 'secret123',
            'rol_id' => $rol->id,
        ]);

        $this->empleado->update(['usuario_id' => $usuario->id]);

        $this->postJson('/api/v1/usuarios', [
            'email' => 'otro-barbero@test.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'rol_id' => $rol->id,
            'empleado_id' => $this->empleado->id,
        ])->assertStatus(422)
            ->assertJsonValidationErrors('empleado_id');
    }

    public function test_admin_puede_actualizar_correo_y_password(): void
    {
        $rol = Rol::firstOrCreate([
            'nombre' => Rol::TRABAJADOR,
        ], [
            'descripcion' => 'Barbero',
        ]);

        $usuario = Usuario::create([
            'email' => 'barbero-editar@test.com',
            'password' => 'secret123',
            'rol_id' => $rol->id,
        ]);

        $this->patchJson('/api/v1/usuarios/'.$usuario->id, [
            'email' => 'barbero-editado@test.com',
            'password' => 'nueva-clave-123',
            'password_confirmation' => 'nueva-clave-123',
        ])->assertOk()
            ->assertJsonPath('data.email', 'barbero-editado@test.com');

        $usuario->refresh();

        $this->assertSame('barbero-editado@test.com', $usuario->email);
        $this->assertTrue(Hash::check('nueva-clave-123', $usuario->password));
    }

    public function test_cambiar_rol_desvincula_al_barbero_y_revoca_tokens(): void
    {
        $rolTrabajador = Rol::firstOrCreate([
            'nombre' => Rol::TRABAJADOR,
        ], [
            'descripcion' => 'Barbero',
        ]);

        $usuario = Usuario::create([
            'email' => 'barbero-a-admin@test.com',
            'password' => 'secret123',
            'rol_id' => $rolTrabajador->id,
        ]);

        $this->empleado->update(['usuario_id' => $usuario->id]);
        $token = $usuario->createToken('test')->accessToken;

        $this->patchJson('/api/v1/usuarios/'.$usuario->id, [
            'rol_id' => Rol::where('nombre', Rol::ADMIN)->value('id'),
        ])->assertOk()
            ->assertJsonPath('data.rol', Rol::ADMIN);

        $this->assertNull($this->empleado->fresh()->usuario_id);
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $token->id]);
    }

    public function test_no_puede_cambiar_su_propio_rol_ni_eliminarse(): void
    {
        $this->patchJson('/api/v1/usuarios/'.$this->admin->id, [
            'rol_id' => Rol::where('nombre', Rol::TRABAJADOR)->value('id'),
        ])->assertStatus(422)
            ->assertJsonValidationErrors('rol_id');

        $this->deleteJson('/api/v1/usuarios/'.$this->admin->id)
            ->assertStatus(422)
            ->assertJsonValidationErrors('usuario');
    }

    public function test_barbero_no_puede_gestionar_usuarios(): void
    {
        $rol = Rol::firstOrCreate([
            'nombre' => Rol::TRABAJADOR,
        ], [
            'descripcion' => 'Barbero',
        ]);

        $barbero = Usuario::create([
            'email' => 'barbero-sin-permiso@test.com',
            'password' => 'secret123',
            'rol_id' => $rol->id,
        ]);

        Sanctum::actingAs($barbero);

        $this->getJson('/api/v1/usuarios')->assertForbidden();
        $this->postJson('/api/v1/usuarios', [])->assertForbidden();
    }

    public function test_eliminar_usuario_desvincula_empleado(): void
    {
        $rol = Rol::firstOrCreate([
            'nombre' => Rol::TRABAJADOR,
        ], [
            'descripcion' => 'Barbero',
        ]);

        $usuario = Usuario::create([
            'email' => 'barbero-eliminar@test.com',
            'password' => 'secret123',
            'rol_id' => $rol->id,
        ]);

        $this->empleado->update(['usuario_id' => $usuario->id]);

        $this->deleteJson('/api/v1/usuarios/'.$usuario->id)->assertOk();

        $this->assertDatabaseMissing('usuarios', ['id' => $usuario->id]);
        $this->assertNull($this->empleado->fresh()->usuario_id);
    }
}
