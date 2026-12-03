import { CalendarDays } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import {
  capitalize,
  formatDate,
  openDaysISO,
  todayISO,
} from '@/shared/lib/format'

const weekdayFormatter = new Intl.DateTimeFormat('es-BO', { weekday: 'short' })
const monthFormatter = new Intl.DateTimeFormat('es-BO', { month: 'short' })

export function DatePickerDias({
  value,
  onChange,
  count = 14,
}: {
  value: string
  onChange: (fecha: string) => void
  count?: number
}) {
  const days = openDaysISO(todayISO(), count)

  return (
    <div className="space-y-2">
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {days.map((fecha) => {
          const date = new Date(`${fecha}T12:00:00`)
          const selected = fecha === value

          return (
            <button
              key={fecha}
              type="button"
              onClick={() => onChange(fecha)}
              aria-pressed={selected}
              title={formatDate(fecha, true)}
              className={cn(
                'flex min-w-16 shrink-0 flex-col items-center gap-0.5 rounded-xl border px-3 py-2 transition',
                selected
                  ? 'border-gold bg-gold text-ink'
                  : 'border-line bg-coal text-muted hover:border-gold/40 hover:text-cream',
              )}
            >
              <span className="text-[9px] font-bold tracking-wide uppercase">
                {capitalize(weekdayFormatter.format(date))}
              </span>
              <span className="font-display text-2xl leading-none">{date.getDate()}</span>
              <span className="text-[9px] uppercase">{monthFormatter.format(date)}</span>
            </button>
          )
        })}
      </div>
      <p className="flex items-center gap-1.5 text-[11px] text-muted">
        <CalendarDays className="size-3.5 text-gold" />
        {formatDate(value, true)}
      </p>
    </div>
  )
}
