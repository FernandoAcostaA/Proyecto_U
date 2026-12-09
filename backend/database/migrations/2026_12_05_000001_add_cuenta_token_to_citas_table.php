<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('citas', function (Blueprint $table) {
            $table->string('cuenta_token', 64)->nullable()->unique()->after('verificacion_expira_en');
            $table->timestamp('cuenta_token_expira_en')->nullable()->after('cuenta_token');
        });
    }

    public function down(): void
    {
        Schema::table('citas', function (Blueprint $table) {
            $table->dropUnique(['cuenta_token']);
            $table->dropColumn(['cuenta_token', 'cuenta_token_expira_en']);
        });
    }
};
