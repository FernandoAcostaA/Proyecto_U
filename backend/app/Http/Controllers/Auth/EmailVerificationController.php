<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Usuario;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class EmailVerificationController extends Controller
{
    public function verify(Request $request, int $id, string $hash): RedirectResponse
    {
        $usuario = Usuario::findOrFail($id);

        if (! hash_equals((string) $hash, sha1($usuario->getEmailForVerification()))) {
            abort(403, 'El enlace de verificacion no es valido.');
        }

        if ($usuario->hasVerifiedEmail()) {
            return $this->redirigir('ya_verificado');
        }

        $usuario->markEmailAsVerified();

        return $this->redirigir('verificado');
    }

    protected function redirigir(string $estado): RedirectResponse
    {
        $url = rtrim((string) config('blackhound.frontend_url'), '/').'/email/verificado';

        return redirect()->away($url.'?'.http_build_query(['estado' => $estado]));
    }
}
