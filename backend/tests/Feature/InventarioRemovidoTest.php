<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class InventarioRemovidoTest extends TestCase
{
    use DatabaseTransactions;
    use InteractuaConAgenda;

    protected function setUp(): void
    {
        parent::setUp();

        $this->prepararAgenda();
        Sanctum::actingAs($this->admin);
    }

    public function test_endpoints_de_inventario_ya_no_existen(): void
    {
        $this->getJson('/api/v1/productos')->assertNotFound();
        $this->getJson('/api/v1/productos/stock-bajo')->assertNotFound();
        $this->getJson('/api/v1/proveedores')->assertNotFound();
        $this->getJson('/api/v1/reportes/stock')->assertNotFound();
    }

    public function test_tablas_de_inventario_fueron_eliminadas(): void
    {
        foreach (['productos', 'proveedores', 'servicio_producto', 'movimientos_stock'] as $tabla) {
            $this->assertFalse(Schema::hasTable($tabla), "La tabla {$tabla} sigue existiendo.");
        }
    }

    public function test_dashboard_ya_no_expone_inventario(): void
    {
        $this->getJson('/api/v1/reportes/dashboard')
            ->assertOk()
            ->assertJsonMissingPath('inventario');
    }
}
