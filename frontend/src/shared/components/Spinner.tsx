import { Loader2 } from 'lucide-react'
import { cn } from '@/shared/lib/cn'

export function Spinner({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center justify-center py-12', className)}>
      <Loader2 className="size-6 animate-spin text-gold" />
      <span className="sr-only">Cargando</span>
    </div>
  )
}

export function FullPageSpinner() {
  return (
    <div className="grid min-h-screen place-items-center bg-ink">
      <div className="flex flex-col items-center gap-4">
        <div className="grid size-14 place-items-center rounded-2xl bg-gold/10">
          <Loader2 className="size-7 animate-spin text-gold" />
        </div>
        <p className="text-sm text-muted">Cargando Blackhound...</p>
      </div>
    </div>
  )
}
