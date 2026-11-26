import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Brand } from '@/shared/components/Brand'
import { Button } from '@/shared/components/Button'

export function NotFoundPage() {
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-ink px-4">
      <div className="absolute inset-0 bg-grid opacity-50" />
      <div className="absolute top-1/3 left-1/2 size-96 -translate-x-1/2 rounded-full bg-gold/8 blur-[100px]" />
      <div className="relative max-w-md text-center">
        <div className="flex justify-center">
          <Brand />
        </div>
        <p className="mt-10 font-display text-8xl leading-none tracking-wide text-gold/30">404</p>
        <h1 className="mt-2 font-display text-4xl tracking-wide text-cream">Página no encontrada</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          La dirección que buscas no existe o fue movida. Vuelve al inicio para seguir navegando.
        </p>
        <div className="mt-7 flex justify-center gap-2">
          <Link to="/">
            <Button variant="outline" icon={<ArrowLeft className="size-4" />}>
              Ir al inicio
            </Button>
          </Link>
          <Link to="/login">
            <Button icon={<Compass className="size-4" />}>Ingresar</Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
