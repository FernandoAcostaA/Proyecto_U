import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

type Tone = 'error' | 'success' | 'info'

const styles: Record<Tone, string> = {
  error: 'border-danger/30 bg-danger/10 text-danger',
  success: 'border-success/30 bg-success/10 text-success',
  info: 'border-gold/25 bg-gold/10 text-gold-soft',
}

const icons: Record<Tone, ReactNode> = {
  error: <CircleAlert className="size-4 shrink-0" />,
  success: <CircleCheck className="size-4 shrink-0" />,
  info: <Info className="size-4 shrink-0" />,
}

export function Alert({
  tone = 'info',
  children,
  onClose,
  className,
}: {
  tone?: Tone
  children: ReactNode
  onClose?: () => void
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed',
        styles[tone],
        className,
      )}
    >
      {icons[tone]}
      <div className="min-w-0 flex-1">{children}</div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-md p-0.5 opacity-70 transition hover:opacity-100"
          aria-label="Cerrar aviso"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}
