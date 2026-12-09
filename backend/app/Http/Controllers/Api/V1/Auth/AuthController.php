<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Auth\ForgotPasswordRequest;
use App\Http\Requests\Api\V1\Auth\LoginRequest;
use App\Http\Requests\Api\V1\Auth\RegisterRequest;
use App\Http\Requests\Api\V1\Auth\ResetPasswordRequest;
use App\Http\Resources\V1\ClienteResource;
use App\Http\Resources\V1\UsuarioResource;
use App\Services\Auth\AuthService;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function __construct(protected AuthService $service) {}

    public function register(RegisterRequest $request): JsonResponse
    {
        $result = $this->service->register($request->validated());

        return response()->json([
            'message' => 'Registro exitoso.',
            'token' => $result['token'],
            'usuario' => new UsuarioResource($result['usuario']),
            'cliente' => new ClienteResource($result['cliente']),
        ], 201);
    }

    public function resendVerification(Request $request): JsonResponse
    {
        $usuario = $request->user();

        if ($usuario->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Tu correo ya esta verificado.',
            ]);
        }

        $usuario->sendEmailVerificationNotification();

        return response()->json([
            'message' => 'Te enviamos un nuevo enlace de verificacion.',
        ]);
    }

    public function forgotPassword(ForgotPasswordRequest $request): JsonResponse
    {
        $status = Password::sendResetLink($request->only('email'));

        if ($status === Password::RESET_THROTTLED) {
            return response()->json([
                'message' => 'Espera un momento antes de solicitar otro enlace.',
            ], 429);
        }

        return response()->json([
            'message' => 'Si el correo esta registrado, te enviamos un enlace para restablecer la contrasena.',
        ]);
    }

    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $status = Password::reset(
            $request->only('email', 'token', 'password', 'password_confirmation'),
            function ($usuario, string $password) {
                $usuario->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

                if (! $usuario->hasVerifiedEmail()) {
                    $usuario->markEmailAsVerified();
                }

                $usuario->tokens()->delete();

                event(new PasswordReset($usuario));
            },
        );

        if ($status === Password::PASSWORD_RESET) {
            return response()->json([
                'message' => 'Contrasena restablecida correctamente.',
            ]);
        }

        $mensaje = match ($status) {
            Password::INVALID_TOKEN,
            Password::INVALID_USER => 'El enlace de restablecimiento no es valido o expiro.',
            default => 'No se pudo restablecer la contrasena.',
        };

        throw ValidationException::withMessages([
            'email' => [$mensaje],
        ]);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $result = $this->service->login($request->validated());

        return response()->json([
            'message' => 'Sesion iniciada.',
            'token' => $result['token'],
            'usuario' => new UsuarioResource($result['usuario']),
        ]);
    }

    public function logout(): JsonResponse
    {
        $this->service->logout(Auth::user());

        return response()->json([
            'message' => 'Sesion cerrada.',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'usuario' => new UsuarioResource($request->user()->load('rol', 'cliente', 'empleado')),
        ]);
    }
}
