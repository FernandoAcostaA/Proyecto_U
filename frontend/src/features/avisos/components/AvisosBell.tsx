import { Bell, BellOff, BellRing, CalendarX, CheckCheck, Loader2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getApiError } from '@/shared/api/client'
import { cn } from '@/shared/lib/cn'
import { formatDate } from '@/shared/lib/format'
import { avisosApi } from '@/features/avisos/api'
import type { Aviso } from '@/features/avisos/types'

function tiempoRelativo(value: string | null) {
  if (!value) return ''

  const fecha = new Date(value)

  if (Number.isNaN(fecha.getTime())) return ''

  const minutos = Math.floor((Date.now() - fecha.getTime()) / 60000)

  if (minutos < 1) return 'Ahora'
  if (minutos < 60) return `Hace ${minutos} min`

  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `Hace ${horas} h`

  const dias = Math.floor(horas / 24)
  if (dias < 7) return `Hace ${dias} d`

  return formatDate(value)
}

export function AvisosBell() {
  const [open, setOpen] = useState(false)
  const [avisos, setAvisos] = useState<Aviso[]>([])
  const [noLeidos, setNoLeidos] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const panelRef = useRef<HTMLDivElement>(null)

  const cargarNoLeidos = useCallback(async () => {
    try {
      const data = await avisosApi.noLeidos()
      setNoLeidos(data.no_leidos)
    } catch {
      return
    }
  }, [])

  const cargar = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await avisosApi.list()
      setAvisos(data.data)
      setNoLeidos(data.no_leidos)
    } catch (caught) {
      setError(getApiError(caught))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void cargarNoLeidos()

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void cargarNoLeidos()
      }
    }, 30000)

    return () => window.clearInterval(interval)
  }, [cargarNoLeidos])

  useEffect(() => {
    if (open) {
      void cargar()
    }
  }, [cargar, open])

  useEffect(() => {
    if (!open) return

    const handleClick = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)

    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const marcarLeida = async (aviso: Aviso) => {
    if (aviso.leida) return

    setAvisos((prev) => prev.map((item) => (item.id === aviso.id ? { ...item, leida: true } : item)))
    setNoLeidos((prev) => Math.max(0, prev - 1))

    try {
      const data = await avisosApi.marcarLeida(aviso.id)
      setNoLeidos(data.no_leidos)
    } catch {
      void cargar()
    }
  }

  const marcarTodas = async () => {
    setAvisos((prev) => prev.map((item) => ({ ...item, leida: true })))
    setNoLeidos(0)

    try {
      const data = await avisosApi.marcarTodas()
      setNoLeidos(data.no_leidos)
    } catch {
      void cargar()
    }
  }

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'relative grid size-10 place-items-center rounded-xl border transition',
          open
            ? 'border-gold/40 bg-gold/10 text-gold'
            : 'border-line bg-coal text-muted hover:border-gold/40 hover:text-gold',
        )}
        aria-label="Avisos"
        aria-expanded={open}
      >
        {noLeidos > 0 ? <BellRing className="size-4" /> : <Bell className="size-4" />}
        {noLeidos > 0 && (
          <span className="absolute -top-1.5 -right-1.5 grid min-w-5 place-items-center rounded-full bg-gold px-1 py-0.5 text-[10px] font-bold leading-none text-ink">
            {noLeidos > 9 ? '9+' : noLeidos}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute top-full right-0 z-50 mt-2 w-80 max-w-[calc(100vw_-_2rem)] overflow-hidden rounded-2xl border border-line bg-coal shadow-2xl">
          <div className="flex items-center justify-between gap-3 border-b border-line/70 px-4 py-3">
            <div>
              <p className="text-xs font-bold text-cream">Avisos</p>
              <p className="text-[10px] text-muted">
                {noLeidos > 0 ? `${noLeidos} sin leer` : 'Todo al día'}
              </p>
            </div>
            {noLeidos > 0 && (
              <button
                type="button"
                onClick={() => void marcarTodas()}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-gold transition hover:bg-gold/10"
              >
                <CheckCheck className="size-3.5" />
                Marcar todas
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto scrollbar-thin">
            {loading ? (
              <div className="flex items-center justify-center gap-2 px-4 py-8 text-xs text-muted">
                <Loader2 className="size-4 animate-spin text-gold" />
                Cargando avisos...
              </div>
            ) : error ? (
              <div className="px-4 py-6 text-center">
                <p className="text-xs text-danger">{error}</p>
                <button
                  type="button"
                  onClick={() => void cargar()}
                  className="mt-2 text-[11px] font-bold text-gold"
                >
                  Reintentar
                </button>
              </div>
            ) : avisos.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <BellOff className="mx-auto size-6 text-muted/50" />
                <p className="mt-2 text-xs font-semibold text-cream">No tienes avisos</p>
                <p className="mt-1 text-[10px] text-muted">
                  Aquí aparecerán las cancelaciones de citas.
                </p>
              </div>
            ) : (
              avisos.map((aviso) => (
                <button
                  key={aviso.id}
                  type="button"
                  onClick={() => void marcarLeida(aviso)}
                  className={cn(
                    'flex w-full gap-3 border-b border-line/40 px-4 py-3 text-left transition last:border-0 hover:bg-white/[0.03]',
                    !aviso.leida && 'bg-gold/[0.06]',
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg',
                      aviso.leida ? 'bg-white/5 text-muted' : 'bg-gold/15 text-gold',
                    )}
                  >
                    <CalendarX className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start gap-2">
                      <span className="text-xs font-bold text-cream">{aviso.titulo}</span>
                      {!aviso.leida && (
                        <span className="mt-1 ml-auto size-1.5 shrink-0 rounded-full bg-gold" />
                      )}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
                      {aviso.mensaje}
                    </span>
                    <span className="mt-1 block text-[10px] text-muted/70">
                      {tiempoRelativo(aviso.creada_en)}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

