<?php

namespace Tests\Feature;

use App\Models\Cita;
use App\Models\Pago;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PagoApiTest extends TestCase
{
    use DatabaseTransactions;
    use InteractuaConAgenda;

    protected function setUp(): void
    {
        parent::setUp();

        $this->prepararAgenda();
        Sanctum::actingAs($this->admin);
    }

    public function test_listado_y_detalle_de_pagos(): void
    {
        $cita = Cita::create([
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => now()->subHour(),
            'fecha_hora_fin' => now()->subHour()->addMinutes(30),
            'estado' => Cita::ESTADO_COMPLETADA,
        ]);

        $pago = Pago::create([
            'cita_id' => $cita->id,
            'monto' => 25,
            'metodo' => Pago::METODO_TARJETA,
            'estado' => Pago::ESTADO_PAGADO,
            'pagado_en' => now(),
        ]);

        $this->getJson('/api/v1/pagos')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $pago->id)
            ->assertJsonPath('data.0.cita.id', $cita->id)
            ->assertJsonPath('data.0.cita.cliente', $this->cliente->nombre)
            ->assertJsonPath('data.0.cita.servicio', $this->servicio->nombre);

        $this->getJson('/api/v1/pagos/'.$pago->id)
            ->assertOk()
            ->assertJsonPath('data.id', $pago->id)
            ->assertJsonPath('data.estado', Pago::ESTADO_PAGADO);
    }

    public function test_citas_por_cobrar_solo_incluye_completadas_sin_pago(): void
    {
        $cobrar = Cita::create([
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => now()->subHours(2),
            'fecha_hora_fin' => now()->subHours(2)->addMinutes(30),
            'estado' => Cita::ESTADO_COMPLETADA,
        ]);

        $pagada = Cita::create([
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => now()->subHours(3),
            'fecha_hora_fin' => now()->subHours(3)->addMinutes(30),
            'estado' => Cita::ESTADO_COMPLETADA,
        ]);

        Pago::create([
            'cita_id' => $pagada->id,
            'monto' => 25,
            'metodo' => Pago::METODO_EFECTIVO,
            'estado' => Pago::ESTADO_PAGADO,
            'pagado_en' => now(),
        ]);

        Cita::create([
            'cliente_id' => $this->cliente->id,
            'empleado_id' => $this->empleado->id,
            'servicio_id' => $this->servicio->id,
            'fecha_hora_inicio' => now()->addHour(),
            'fecha_hora_fin' => now()->addHour()->addMinutes(30),
            'estado' => Cita::ESTADO_CONFIRMADA,
        ]);

        $this->getJson('/api/v1/pagos/citas-por-cobrar')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $cobrar->id)
            ->assertJsonPath('data.0.cliente.nombre', $this->cliente->nombre)
            ->assertJsonPath('data.0.servicio.nombre', $this->servicio->nombre);
    }
}
