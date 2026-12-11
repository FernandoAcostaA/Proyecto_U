import { Banknote, Loader2, Receipt } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Button } from '@/shared/components/Button'
import { EmptyState } from '@/shared/components/EmptyState'
import { Field, Input, Select } from '@/shared/components/Field'
import { Modal } from '@/shared/components/Modal'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import { formatCurrency, formatDate, formatTime } from '@/shared/lib/format'
import { notificarExito } from '@/shared/lib/sweetAlert'
import { pagosApi } from '@/features/pagos/api'
import type { MetodoPago } from '@/features/pagos/types'

const metodos: Array<{ value: MetodoPago; label: string }> = [
  { value: 'efectivo', label: 'Efectivo' },
  { value: 'tarjeta', label: 'Tarjeta' },
  { value: 'transferencia', label: 'Transferencia' },
  { value: 'qr', label: 'QR' },
  { value: 'otro', label: 'Otro' },
]

export function RegistrarPagoModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  onSaved: () => void
}) {
  const citas = useApiData(() => pagosApi.citasPorCobrar(), [open], open)
  const [citaId, setCitaId] = useState('')
  const [metodo, setMetodo] = useState<MetodoPago>('efectivo')
  const [monto, setMonto] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setCitaId('')
    setMetodo('efectivo')
    setMonto('')
    setError('')
  }, [open])

  const seleccionada = citas.data?.find((cita) => cita.id === Number(citaId))

  useEffect(() => {
    if (!seleccionada) return
    setMonto(String(seleccionada.servicio?.precio ?? ''))
  }, [seleccionada])

  const submit = async () => {
    const cita = Number(citaId)

    if (!cita) {
      setError('Selecciona la cita que vas a cobrar.')
      return
    }

    setSaving(true)
    setError('')

    try {
      await pagosApi.create({
        cita_id: cita,
        metodo,
        ...(monto ? { monto: Number(monto) } : {}),
      })
      notificarExito('Pago registrado')
      onSaved()
      onClose()
    } catch (caught) {
      setError(getApiError(caught))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Registrar pago"
      description="Cobra una cita completada que aún no tenga pago registrado."
    >
      {error && (
        <Alert tone="error" className="mb-4">
          {error}
        </Alert>
      )}

      {citas.loading ? (
        <Spinner className="py-10" />
      ) : citas.data && citas.data.length > 0 ? (
        <div className="space-y-4">
          <Field label="Cita por cobrar" required>
            <Select value={citaId} onChange={(event) => setCitaId(event.target.value)}>
              <option value="">Selecciona una cita</option>
              {citas.data.map((cita) => (
                <option key={cita.id} value={cita.id}>
                  {formatDate(cita.fecha_hora_inicio)} {formatTime(cita.fecha_hora_inicio)} ·{' '}
                  {cita.cliente?.nombre ?? 'Cliente'} · {cita.servicio?.nombre ?? 'Servicio'}
                </option>
              ))}
            </Select>
          </Field>

          {seleccionada && (
            <div className="rounded-xl border border-line/70 bg-ink/40 p-3.5 text-xs text-muted">
              <p className="font-bold text-cream">
                {seleccionada.cliente?.nombre ?? 'Cliente'}
              </p>
              <p className="mt-1">
                {seleccionada.servicio?.nombre ?? 'Servicio'} ·{' '}
                {seleccionada.empleado?.nombre ?? 'Barbero'}
              </p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-gold">
                <Receipt className="size-3.5" />
                Precio del servicio: {formatCurrency(seleccionada.servicio?.precio)}
              </p>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Método" required>
              <Select value={metodo} onChange={(event) => setMetodo(event.target.value as MetodoPago)}>
                {metodos.map((opcion) => (
                  <option key={opcion.value} value={opcion.value}>
                    {opcion.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Monto" hint="Déjalo vacío para usar el precio del servicio.">
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={monto}
                onChange={(event) => setMonto(event.target.value)}
                placeholder="0.00"
              />
            </Field>
          </div>

          <Button
            className="w-full"
            loading={saving}
            icon={<Banknote className="size-4" />}
            onClick={() => void submit()}
          >
            Registrar pago
          </Button>
        </div>
      ) : (
        <EmptyState
          icon={<Receipt className="size-5" />}
          title="Sin citas por cobrar"
          description="Al completar una cita se genera su pago automáticamente. Si necesitas corregir un pago, puedes actualizar su método o estado desde el listado."
          className="border-0 px-0 py-8"
        />
      )}

      {citas.loading && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted">
          <Loader2 className="size-3.5 animate-spin" />
          Buscando citas…
        </p>
      )}
    </Modal>
  )
}
