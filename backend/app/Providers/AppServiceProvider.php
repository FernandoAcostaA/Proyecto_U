<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('login', function (Request $request) {
            $email = Str::lower((string) $request->input('email'));

            return Limit::perMinute(10)
                ->by($email.'|'.$request->ip())
                ->response(fn () => response()->json([
                    'message' => 'Demasiados intentos de inicio de sesion. Intenta nuevamente en un minuto.',
                ], 429));
        });

        RateLimiter::for('register', function (Request $request) {
            return Limit::perMinute(10)
                ->by($request->ip())
                ->response(fn () => response()->json([
                    'message' => 'Demasiados registros desde esta direccion. Intenta nuevamente en un minuto.',
                ], 429));
        });

        RateLimiter::for('public-booking', function (Request $request) {
            $contacto = Str::lower((string) ($request->input('email') ?: $request->input('telefono')));

            return [
                Limit::perMinute(5)
                    ->by('ip:'.$request->ip())
                    ->response(fn () => response()->json([
                        'message' => 'Demasiadas reservas desde esta direccion. Intenta nuevamente en un minuto.',
                    ], 429)),
                Limit::perMinute(5)
                    ->by('contacto:'.$contacto)
                    ->response(fn () => response()->json([
                        'message' => 'Demasiadas reservas para este contacto. Intenta nuevamente en un minuto.',
                    ], 429)),
            ];
        });

        RateLimiter::for('forgot-password', function (Request $request) {
            return Limit::perMinute(3)
                ->by(Str::lower((string) $request->input('email')).'|'.$request->ip())
                ->response(fn () => response()->json([
                    'message' => 'Demasiadas solicitudes. Intenta nuevamente en un minuto.',
                ], 429));
        });

        RateLimiter::for('reset-password', function (Request $request) {
            return Limit::perMinute(5)
                ->by($request->ip())
                ->response(fn () => response()->json([
                    'message' => 'Demasiados intentos. Intenta nuevamente en un minuto.',
                ], 429));
        });
    }
}
