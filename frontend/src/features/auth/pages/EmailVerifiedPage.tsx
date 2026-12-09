import { CheckCircle2, CircleAlert, LogIn } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '@/shared/components/Button'
import { AuthShell } from '@/features/auth/components/AuthShell'

export function EmailVerifiedPage() {
  const [searchParams] = useSearchParams()
  const estado = searchParams.get('estado')
  const verificado = estado === 'verificado'
  const yaVerificado = estado === 'ya_verificado'

  return (
    <AuthShell>
      <div>
        <div
          className={`grid size-16 place-items-center rounded-2xl border ${
            verificado || yaVerificado
              ? 'border-success/30 bg-success/10 text-success'
              : 'border-amber-400/30 bg-amber-400/10 text-amber-300'
          }`}
        >
          {verificado || yaVerificado ? (
            <CheckCircle2 className="size-8" />
          ) : (
            <CircleAlert className="size-8" />
          )}
        </div>

        <h1 className="mt-4 font-display text-5xl leading-none tracking-wide text-cream">
          {verificado
            ? 'Correo verificado'
            : yaVerificado
              ? 'Tu correo ya estaba verificado'
              : 'No pudimos verificar tu correo'}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted">
          {verificado || yaVerificado
            ? 'Tu cuenta está activa. Inicia sesión para consultar y gestionar tus citas.'
            : 'El enlace es inválido o expiró. Inicia sesión y solicita un nuevo enlace desde tu cuenta.'}
        </p>

        <Link to="/login">
          <Button className="mt-6 w-full" icon={<LogIn className="size-4" />}>
            Iniciar sesión
          </Button>
        </Link>
      </div>
    </AuthShell>
  )
}
