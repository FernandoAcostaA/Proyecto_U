<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Pares clave/valor para ajustes editables desde el panel de administracion
 * (por ejemplo el porcentaje global de comision del barbero).
 */
class Configuracion extends Model
{
    protected $table = 'configuraciones';

    public $incrementing = false;

    protected $primaryKey = 'clave';

    protected $fillable = ['clave', 'valor'];

    protected $casts = [
        'valor' => 'string',
    ];

    public static function obtener(string $clave, ?string $default = null): ?string
    {
        $valor = static::query()->where('clave', $clave)->value('valor');

        return $valor ?? $default;
    }

    public static function establecer(string $clave, string $valor): void
    {
        static::updateOrCreate(['clave' => $clave], ['valor' => $valor]);
    }
}
