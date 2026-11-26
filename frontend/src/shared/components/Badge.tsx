import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import type { BadgeTone } from '@/shared/lib/citaStatus'

const tones: Record<BadgeTone, string> = {
  neutral: 'border-line bg-white/5 text-muted',
  gold: 'border-gold/30 bg-gold/10 text-gold-soft',
  success: 'border-success/25 bg-success/10 text-success',
  danger: 'border-danger/25 bg-danger/10 text-danger',
  info: 'border-sky-400/25 bg-sky-400/10 text-sky-300',
  warning: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
}

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone
  className?: string
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
