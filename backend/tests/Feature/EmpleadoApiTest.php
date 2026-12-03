<?php

namespace Tests\Feature;

use App\Models\Empleado;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EmpleadoApiTest extends TestCase
{
    use DatabaseTransactions;
    use InteractuaConAgenda;

    protected function setUp(): void
    {
        parent::setUp();

        $this->prepararAgenda();
        Sanctum::actingAs($this->admin);
    }

    public function test_listado_de_empleados(): void
    {
        $this->getJson('/api/v1/empleados')
            ->assertOk()
            ->assertJsonFragment([
                'id' => $this->empleado->id,
                'nombre' => $this->empleado->nombre,
            ]);
    }

    public function test_ver_detalle_de_empleado(): void
    {
        $this->getJson('/api/v1/empleados/'.$this->empleado->id)
            ->assertOk()
            ->assertJsonPath('data.id', $this->empleado->id)
            ->assertJsonPath('data.nombre', $this->empleado->nombre);
    }

    public function test_crear_y_actualizar_empleado(): void
    {
        $response = $this->postJson('/api/v1/empleados', [
            'nombre' => 'Barbero Nuevo',
            'telefono' => '78300100',
            'comision_base' => 35,
            'fecha_ingreso' => now()->subMonth()->toDateString(),
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.nombre', 'Barbero Nuevo');

        $empleadoId = $response->json('data.id');

        $this->patchJson('/api/v1/empleados/'.$empleadoId, [
            'nombre' => 'Barbero Editado',
        ])->assertOk()
            ->assertJsonPath('data.nombre', 'Barbero Editado');

        $this->assertDatabaseHas('empleados', [
            'id' => $empleadoId,
            'nombre' => 'Barbero Editado',
        ]);
    }

    public function test_admin_puede_reemplazar_y_vaciar_servicios(): void
    {
        $this->assertCount(1, $this->empleado->servicios);

        $this->patchJson('/api/v1/empleados/'.$this->empleado->id, [
            'servicios' => [],
        ])->assertOk();

        $this->assertCount(0, $this->empleado->fresh()->servicios);

        $this->patchJson('/api/v1/empleados/'.$this->empleado->id, [
            'servicios' => [$this->servicio->id],
        ])->assertOk();

        $this->assertCount(1, $this->empleado->fresh()->servicios);
    }

    public function test_eliminar_empleado(): void
    {
        $empleado = Empleado::create([
            'nombre' => 'Barbero Eliminable',
            'fecha_ingreso' => now()->subMonth()->toDateString(),
        ]);

        $this->deleteJson('/api/v1/empleados/'.$empleado->id)->assertOk();

        $this->assertDatabaseMissing('empleados', [
            'id' => $empleado->id,
        ]);
    }

    public function test_admin_puede_desactivar_y_reactivar_empleado(): void
    {
        $this->patchJson('/api/v1/empleados/'.$this->empleado->id, [
            'activo' => false,
        ])->assertOk()
            ->assertJsonPath('data.activo', false);

        $this->assertFalse($this->empleado->fresh()->activo);

        $this->getJson('/api/v1/publico/barberos')
            ->assertOk()
            ->assertJsonMissing(['id' => $this->empleado->id]);

        $this->postJson('/api/v1/publico/citas', [
            'nombre' => 'Cliente Inactivo',
            'telefono' => '78008888',
            'consentimiento' => true,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => now()->addDays(2)->setTime(10, 0)->format('Y-m-d H:i:s'),
        ])->assertStatus(422)
            ->assertJsonValidationErrors('empleado_id');

        $this->patchJson('/api/v1/empleados/'.$this->empleado->id, [
            'activo' => true,
        ])->assertOk()
            ->assertJsonPath('data.activo', true);
    }

    public function test_desactivar_barbero_revoca_sus_tokens(): void
    {
        $rol = Rol::firstOrCreate([
            'nombre' => Rol::TRABAJADOR,
        ], [
            'descripcion' => 'Barbero',
        ]);

        $usuario = Usuario::create([
            'email' => 'barbero-token@test.com',
            'password' => bcrypt('secret123'),
            'rol_id' => $rol->id,
        ]);

        $this->empleado->update(['usuario_id' => $usuario->id]);
        $token = $usuario->createToken('test')->accessToken;

        $this->patchJson('/api/v1/empleados/'.$this->empleado->id, [
            'activo' => false,
        ])->assertOk();

        $this->assertDatabaseMissing('personal_access_tokens', [
            'id' => $token->id,
        ]);
    }

    public function test_barbero_puede_cambiar_su_propia_foto(): void
    {
        Storage::fake('public');

        $rol = Rol::firstOrCreate([
            'nombre' => Rol::TRABAJADOR,
        ], [
            'descripcion' => 'Barbero',
        ]);

        $usuario = Usuario::create([
            'email' => 'barbero-foto@test.com',
            'password' => bcrypt('secret123'),
            'rol_id' => $rol->id,
        ]);

        $this->empleado->update(['usuario_id' => $usuario->id]);
        Sanctum::actingAs($usuario);

        $this->getJson('/api/v1/mi-perfil')
            ->assertOk()
            ->assertJsonPath('data.id', $this->empleado->id);

        $this->postJson('/api/v1/mi-perfil/foto', [
            'foto' => UploadedFile::fake()->image('mi-foto.png', width: 256, height: 256),
        ])->assertOk()
            ->assertJsonPath('data.id', $this->empleado->id);

        $this->assertNotNull($this->empleado->fresh()->foto);
        Storage::disk('public')->assertExists($this->empleado->fresh()->foto);

        $this->deleteJson('/api/v1/mi-perfil/foto')
            ->assertOk()
            ->assertJsonPath('data.foto', null);

        $this->assertNull($this->empleado->fresh()->foto);
    }

    public function test_barbero_puede_actualizar_sus_datos(): void
    {
        $rol = Rol::firstOrCreate([
            'nombre' => Rol::TRABAJADOR,
        ], [
            'descripcion' => 'Barbero',
        ]);

        $usuario = Usuario::create([
            'email' => 'barbero-datos@test.com',
            'password' => bcrypt('secret123'),
            'rol_id' => $rol->id,
        ]);

        $this->empleado->update(['usuario_id' => $usuario->id]);
        Sanctum::actingAs($usuario);

        $this->patchJson('/api/v1/mi-perfil', [
            'nombre' => 'Barbero Editado',
            'telefono' => '+591 78138207',
        ])->assertOk()
            ->assertJsonPath('data.nombre', 'Barbero Editado')
            ->assertJsonPath('data.telefono', '78138207');

        $this->assertDatabaseHas('empleados', [
            'id' => $this->empleado->id,
            'nombre' => 'Barbero Editado',
            'telefono' => '78138207',
        ]);
    }

    public function test_subir_y_eliminar_foto(): void
    {
        Storage::fake('public');

        $empleado = Empleado::create([
            'nombre' => 'Barbero Foto',
            'fecha_ingreso' => now()->subMonth()->toDateString(),
        ]);

        $this->postJson('/api/v1/empleados/'.$empleado->id.'/foto', [
            'foto' => UploadedFile::fake()->image('barbero.png', width: 256, height: 256),
        ])->assertOk()
            ->assertJsonPath('data.id', $empleado->id)
            ->assertJsonPath('data.foto', url('storage/'.$empleado->fresh()->foto));

        Storage::disk('public')->assertExists($empleado->fresh()->foto);

        $this->deleteJson('/api/v1/empleados/'.$empleado->id.'/foto')
            ->assertOk()
            ->assertJsonPath('data.foto', null);

        $this->assertNull($empleado->fresh()->foto);
    }
}
