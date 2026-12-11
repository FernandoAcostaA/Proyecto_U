<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('calificaciones', function (Blueprint $table) {
            $table->unsignedSmallInteger('estrellas_barbero')->nullable();
            $table->unsignedSmallInteger('estrellas_atencion')->nullable();
        });

        // Las calificaciones historicas conservan su valor como referencia.
        DB::statement('UPDATE calificaciones SET estrellas_barbero = estrellas, estrellas_atencion = estrellas');

        DB::statement('ALTER TABLE calificaciones ADD CONSTRAINT calificaciones_estrellas_barbero_check CHECK (estrellas_barbero BETWEEN 1 AND 5)');
        DB::statement('ALTER TABLE calificaciones ADD CONSTRAINT calificaciones_estrellas_atencion_check CHECK (estrellas_atencion BETWEEN 1 AND 5)');
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE calificaciones DROP CONSTRAINT IF EXISTS calificaciones_estrellas_barbero_check');
        DB::statement('ALTER TABLE calificaciones DROP CONSTRAINT IF EXISTS calificaciones_estrellas_atencion_check');

        Schema::table('calificaciones', function (Blueprint $table) {
            $table->dropColumn(['estrellas_barbero', 'estrellas_atencion']);
        });
    }
};
