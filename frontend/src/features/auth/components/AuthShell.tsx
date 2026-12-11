import { ArrowUpRight, Scissors, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Brand } from '@/shared/components/Brand'

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-ink lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden border-r border-line/70 bg-coal lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14">
        <div className="absolute inset-0 bg-grid opacity-70" />
        <div className="absolute -top-32 -left-24 size-[28rem] rounded-full bg-gold/10 blur-[110px]" />
        <div className="absolute right-0 bottom-0 size-[24rem] translate-x-1/3 translate-y-1/3 rounded-full bg-gold/10 blur-[100px]" />

        <div className="relative">
          <Brand to="/" />
        </div>

        <div className="relative max-w-xl">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold/25 bg-gold/10 px-3 py-1.5 text-[11px] font-bold tracking-[0.18em] text-gold-soft uppercase">
            <Sparkles className="size-3.5" />
            Gestión para barberías
          </p>
          <h2 className="font-display text-6xl leading-[0.92] tracking-wide text-cream xl:text-7xl">
            Tu barbería,
            <br />
            <span className="text-gold">bajo control.</span>
          </h2>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-muted">
            Agenda, clientes, reservas y comisiones en un solo lugar. Diseñado para que el equipo
            se enfoque en lo que mejor sabe hacer.
          </p>

          <div className="mt-8 grid max-w-md grid-cols-3 gap-3">
            {[
              ['01', 'Agenda diaria y semanal'],
              ['02', 'Reserva pública 24/7'],
              ['03', 'Consentimiento y privacidad'],
            ].map(([number, label]) => (
              <div key={number} className="rounded-xl border border-line/80 bg-ink/50 p-3">
                <p className="font-display text-2xl text-gold">{number}</p>
                <p className="mt-1 text-[11px] leading-snug text-muted">{label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-3 text-xs text-muted">
          <span className="grid size-9 place-items-center rounded-full border border-line bg-ink">
            <Scissors className="size-4 text-gold" />
          </span>
          <span>Blackhound Barber Studio · Santa Cruz, Bolivia</span>
        </div>
      </aside>

      <main className="relative flex min-h-screen flex-col px-5 py-6 sm:px-8 lg:px-12 xl:px-20">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <Brand to="/" compact />
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-muted uppercase transition hover:text-gold"
          >
            Ir al sitio
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <p className="text-center text-[11px] text-muted/60">
          Blackhound · Sistema de gestión de citas
        </p>
      </main>
    </div>
  )
}
