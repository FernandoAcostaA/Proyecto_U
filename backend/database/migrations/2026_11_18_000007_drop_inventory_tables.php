<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('servicio_producto');
        Schema::dropIfExists('movimientos_stock');
        Schema::dropIfExists('productos');
        Schema::dropIfExists('proveedores');
    }

    public function down(): void
    {
        Schema::create('proveedores', function (Blueprint $table) {
            $table->id();
            $table->string('nombre');
            $table->string('telefono')->nullable();
            $table->timestamps();
        });

        Schema::create('productos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('proveedor_id')->nullable()->constrained('proveedores')->nullOnDelete();
            $table->string('nombre');
            $table->unsignedInteger('stock_actual')->default(0);
            $table->unsignedInteger('stock_minimo')->default(0);
            $table->timestamps();
        });

        Schema::create('servicio_producto', function (Blueprint $table) {
            $table->foreignId('servicio_id')->constrained('servicios')->cascadeOnDelete();
            $table->foreignId('producto_id')->constrained('productos')->cascadeOnDelete();
            $table->unsignedInteger('cantidad_usada')->default(1);

            $table->primary(['servicio_id', 'producto_id']);
        });

        Schema::create('movimientos_stock', function (Blueprint $table) {
            $table->id();
            $table->foreignId('producto_id')->constrained('productos')->cascadeOnDelete();
            $table->foreignId('cita_id')->nullable()->constrained('citas')->nullOnDelete();
            $table->string('tipo', 10);
            $table->unsignedInteger('cantidad');
            $table->timestamps();

            $table->index(['producto_id', 'tipo']);
        });

        DB::statement("ALTER TABLE movimientos_stock ADD CONSTRAINT movimientos_tipo_check CHECK (tipo IN ('entrada', 'salida'))");
        DB::statement('ALTER TABLE movimientos_stock ADD CONSTRAINT movimientos_cantidad_check CHECK (cantidad > 0)');
    }
};
