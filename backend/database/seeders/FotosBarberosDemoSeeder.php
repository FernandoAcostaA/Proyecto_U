<?php

namespace Database\Seeders;

use App\Models\Empleado;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class FotosBarberosDemoSeeder extends Seeder
{
    public function run(): void
    {
        $fotos = [
            'Carlos Rojas' => '1.jpg',
            'Luis Fernandez' => '2.jpg',
            'Andrés Salazar' => '3.jpg',
            'Diego Vargas' => '4.jpg',
            'Santiago Mendoza' => '5.jpg',
            'Jorge Castro' => '6.jpg',
        ];

        $directorio = storage_path('app/public/empleados');
        File::ensureDirectoryExists($directorio);

        foreach ($fotos as $nombre => $archivo) {
            $origen = base_path('img/'.$archivo);

            if (! File::exists($origen)) {
                continue;
            }

            $ruta = 'empleados/'.Str::slug($nombre).'.jpg';
            File::copy($origen, storage_path('app/public/'.$ruta));

            Empleado::where('nombre', $nombre)->update(['foto' => $ruta]);
        }
    }
}
