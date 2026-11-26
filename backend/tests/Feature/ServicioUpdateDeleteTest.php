<?php

namespace Tests\Feature;

use App\Models\Servicio;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ServicioUpdateDeleteTest extends TestCase
{
    use DatabaseTransactions;
    use InteractuaConAgenda;

    protected function setUp(): void
    {
        parent::setUp();

        $this->prepararAgenda();
        Sanctum::actingAs($this->admin);
    }

    public function test_actualizar_servicio(): void
    {
        $servicio = Servicio::create([
            'nombre' => 'Servicio Original',
            'duracion_min' => 30,
            'precio' => 25,
        ]);

        $this->patchJson('/api/v1/servicios/'.$servicio->id, [
            'nombre' => 'Servicio Editado',
        ])->assertOk()
            ->assertJsonPath('data.nombre', 'Servicio Editado');

        $this->assertDatabaseHas('servicios', [
            'id' => $servicio->id,
            'nombre' => 'Servicio Editado',
        ]);
    }

    public function test_eliminar_servicio(): void
    {
        $servicio = Servicio::create([
            'nombre' => 'Servicio Eliminable',
            'duracion_min' => 30,
            'precio' => 25,
        ]);

        $this->deleteJson('/api/v1/servicios/'.$servicio->id)->assertOk();

        $this->assertDatabaseMissing('servicios', [
            'id' => $servicio->id,
        ]);
    }

    public function test_servicio_guarda_reemplaza_y_elimina_imagen(): void
    {
        Storage::fake('public');

        $response = $this->postJson('/api/v1/servicios', [
            'nombre' => 'Servicio con Imagen',
            'duracion_min' => 30,
            'precio' => 25,
            'imagen' => $this->imagenPng('servicio-original.png'),
        ])->assertCreated();

        $servicioId = $response->json('data.id');
        $imagenOriginal = $response->json('data.imagen');

        $this->assertNotNull($imagenOriginal);
        Storage::disk('public')->assertExists($imagenOriginal);

        $response = $this->patchJson('/api/v1/servicios/'.$servicioId, [
            'imagen' => $this->imagenPng('servicio-nuevo.png'),
        ])->assertOk();

        $imagenNueva = $response->json('data.imagen');

        Storage::disk('public')->assertMissing($imagenOriginal);
        Storage::disk('public')->assertExists($imagenNueva);

        $this->deleteJson('/api/v1/servicios/'.$servicioId)->assertOk();

        Storage::disk('public')->assertMissing($imagenNueva);
    }

    private function imagenPng(string $nombre): UploadedFile
    {
        return UploadedFile::fake()->createWithContent(
            $nombre,
            base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='),
        );
    }
}
