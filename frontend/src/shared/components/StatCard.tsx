import type { ReactNode } from 'react'
import { Card } from '@/shared/components/Card'
import { cn } from '@/shared/lib/cn'

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = 'gold',
}: {
  label: string
  value: ReactNode
  hint?: string
  icon: ReactNode
  accent?: 'gold' | 'green' | 'blue' | 'red'
}) {
  const accents = {
    gold: 'bg-gold/10 text-gold-soft',
    green: 'bg-success/10 text-success',
    blue: 'bg-sky-400/10 text-sky-300',
    red: 'bg-danger/10 text-danger',
  }

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] text-muted uppercase">{label}</p>
          <p className="mt-2 font-display text-3xl leading-none tracking-wide text-cream sm:text-4xl">
            {value}
          </p>
          {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}
        </div>
        <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', accents[accent])}>
          {icon}
        </span>
      </div>
    </Card>
  )
}
