<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\StoreUsuarioRequest;
use App\Http\Resources\V1\UsuarioResource;
use App\Models\Cliente;
use App\Models\Empleado;
use App\Models\Rol;
use App\Models\Usuario;
use App\Services\Usuarios\UsuarioService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class UsuarioController extends Controller
{
    public function __construct(protected UsuarioService $service) {}

    public function index(Request $request): JsonResponse
    {
        $usuarios = Usuario::with(['rol', 'empleado', 'cliente'])
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = '%'.$request->string('search').'%';

                $query->where(function ($query) use ($search) {
                    $query->where('email', 'ilike', $search)
                        ->orWhereHas('empleado', fn ($query) => $query->where('nombre', 'ilike', $search))
                        ->orWhereHas('cliente', fn ($query) => $query->where('nombre', 'ilike', $search));
                });
            })
            ->when($request->filled('rol'), function ($query) use ($request) {
                $query->whereHas('rol', fn ($query) => $query->where('nombre', $request->string('rol')));
            })
            ->latest()
            ->paginate();

        return UsuarioResource::collection($usuarios)->response();
    }

    public function opciones(): JsonResponse
    {
        return response()->json([
            'roles' => Rol::orderBy('nombre')->get(['id', 'nombre', 'descripcion']),
            'empleados' => Empleado::with('usuario:id,email')
                ->orderBy('nombre')
                ->get(['id', 'nombre', 'usuario_id', 'activo']),
            'clientes' => Cliente::with('usuario:id,email')
                ->orderBy('nombre')
                ->get(['id', 'nombre', 'email', 'usuario_id']),
        ]);
    }

    public function store(StoreUsuarioRequest $request): JsonResponse
    {
        $usuario = $this->service->crear($request->validated());

        return (new UsuarioResource($usuario))->response()->setStatusCode(201);
    }

    public function update(StoreUsuarioRequest $request, Usuario $usuario): JsonResponse
    {
        $data = $request->validated();
        $cambiarPassword = ! empty($data['password']);

        $usuario = $this->service->actualizar($usuario, $data);

        if ($cambiarPassword && ! $request->user()->is($usuario)) {
            $usuario->tokens()->delete();
        }

        return (new UsuarioResource($usuario))->response();
    }

    public function destroy(Request $request, Usuario $usuario): JsonResponse
    {
        if ($request->user()->is($usuario)) {
            throw ValidationException::withMessages([
                'usuario' => 'No puedes eliminar tu propia cuenta.',
            ]);
        }

        if ($usuario->isAdmin()) {
            $totalAdmins = Usuario::whereHas('rol', fn ($query) => $query->where('nombre', Rol::ADMIN))->count();

            if ($totalAdmins <= 1) {
                throw ValidationException::withMessages([
                    'usuario' => 'No puedes eliminar al ultimo administrador.',
                ]);
            }
        }

        $usuario->delete();

        return response()->json(['message' => 'Usuario eliminado.']);
    }
}
