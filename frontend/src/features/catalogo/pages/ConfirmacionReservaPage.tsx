import {
  CalendarCheck,
  CircleCheckBig,
  CircleX,
  Clock3,
  MessageCircle,
  type LucideIcon,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'

type EstadoConfirmacion = 'confirmada' | 'ya_confirmada' | 'expirada' | 'invalida'

const estados: Record<
  EstadoConfirmacion,
  {
    icon: LucideIcon
    tone: string
    badge: string
    badgeTone: 'success' | 'info' | 'warning' | 'danger'
    title: string
    description: string
  }
> = {
  confirmada: {
    icon: CircleCheckBig,
    tone: 'border-success/30 bg-success/10 text-success',
    badge: 'Confirmada',
    badgeTone: 'success',
    title: '¡Reserva confirmada!',
    description:
      'Tu cita quedó registrada. Te enviamos los detalles y la confirmación por WhatsApp.',
  },
  ya_confirmada: {
    icon: CalendarCheck,
    tone: 'border-sky-400/30 bg-sky-400/10 text-sky-300',
    badge: 'Ya confirmada',
    badgeTone: 'info',
    title: 'Esta reserva ya estaba confirmada',
    description: 'No necesitas hacer nada más. Te esperamos en el horario reservado.',
  },
  expirada: {
    icon: Clock3,
    tone: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
    badge: 'Enlace expirado',
    badgeTone: 'warning',
    title: 'El enlace de confirmación expiró',
    description:
      'El plazo para confirmar esta reserva ya pasó. Puedes agendar una nueva cita en línea.',
  },
  invalida: {
    icon: CircleX,
    tone: 'border-danger/30 bg-danger/10 text-danger',
    badge: 'No válida',
    badgeTone: 'danger',
    title: 'No pudimos confirmar la reserva',
    description:
      'El enlace no es válido o la reserva ya no existe. Intenta agendar una nueva cita.',
  },
}

export function ConfirmacionReservaPage() {
  const [searchParams] = useSearchParams()
  const estado = searchParams.get('estado')
  const detalle = estados[estado as EstadoConfirmacion] ?? estados.invalida
  const Icon = detalle.icon

  return (
    <section className="mx-auto flex min-h-[70vh] w-full max-w-3xl items-center px-4 py-16 sm:px-6">
      <Card className="w-full overflow-hidden">
        <div className="border-b border-line/60 bg-coal/50 px-6 py-10 text-center sm:px-10">
          <div
            className={`mx-auto grid size-20 place-items-center rounded-3xl border ${detalle.tone}`}
          >
            <Icon className="size-10" />
          </div>
          <Badge tone={detalle.badgeTone} className="mt-5">
            {detalle.badge}
          </Badge>
          <h1 className="mt-4 font-display text-4xl leading-none tracking-wide text-cream sm:text-5xl">
            {detalle.title}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
            {detalle.description}
          </p>
        </div>

        <div className="flex flex-col gap-3 px-6 py-6 sm:flex-row sm:justify-center sm:px-10">
          <Link to="/#reservar">
            <Button className="w-full" icon={<CalendarCheck className="size-4" />}>
              Reservar otra cita
            </Button>
          </Link>
          <Link to="/">
            <Button variant="outline" className="w-full">
              Volver al inicio
            </Button>
          </Link>
        </div>

        {estado === 'confirmada' && (
          <div className="flex items-start gap-2.5 border-t border-line/60 bg-ink/40 px-6 py-4 text-xs text-muted sm:px-10">
            <MessageCircle className="mt-0.5 size-4 shrink-0 text-gold" />
            <p>
              Si no recibes el mensaje en unos minutos, revisa que tu número de WhatsApp esté
              registrado correctamente o contáctanos por redes sociales.
            </p>
          </div>
        )}
      </Card>
    </section>
  )
}
