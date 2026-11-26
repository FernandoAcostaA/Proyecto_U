import { Link } from 'react-router-dom'
import { cn } from '@/shared/lib/cn'

export function Brand({
  to = '/',
  compact = false,
  className,
}: {
  to?: string
  compact?: boolean
  className?: string
}) {
  return (
    <Link to={to} className={cn('group inline-flex items-center gap-3', className)}>
      <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-gold/30 bg-gold/10">
        <span className="font-display text-2xl leading-none text-gold-soft">B</span>
        <span className="absolute -right-2 -bottom-2 size-5 rounded-full bg-gold/20 blur-md transition group-hover:bg-gold/35" />
      </span>
      <span className="leading-none">
        <span className="block font-display text-2xl tracking-[0.12em] text-cream">
          BLACKHOUND
        </span>
        {!compact && (
          <span className="mt-1 block text-[9px] font-bold tracking-[0.35em] text-muted uppercase">
            Barber Studio
          </span>
        )}
      </span>
    </Link>
  )
}
