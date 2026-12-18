import { Tag } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Button } from '@/shared/components/Button'
import { Field, Input, Select } from '@/shared/components/Field'
import { Modal } from '@/shared/components/Modal'
import { useApiData } from '@/shared/hooks/useApiData'
import type { Promocion, Servicio } from '@/shared/types'
import { catalogoApi } from '@/features/catalogo/api'
import { promocionesApi, type PromocionPayload } from '@/features/promociones/api'

export function PromocionFormModal({
  open,
  promocion,
  onClose,
  onSaved,
}: {
  open: boolean
  promocion: Promocion | null
  onClose: () => void
  onSaved: () => void
}) {
  const catalogo = useApiData(() => catalogoApi.getCatalogo(), [open], open)

  const [nombre, setNombre] = useState('')
  const [servicioId, setServicioId] = useState<number | ''>('')
  const [fechaInicio, setFechaInicio] = useState('')
  const [fechaFin, setFechaFin] = useState('')
  const [descuento, setDescuento] = useState('')
  const [activo, setActivo] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return

    setNombre(promocion?.nombre ?? '')
    setServicioId(promocion?.servicio_id ?? '')
    setFechaInicio(promocion?.fecha_inicio?.slice(0, 10) ?? '')
    setFechaFin(promocion?.fecha_fin?.slice(0, 10) ?? '')
    setDescuento(promocion ? String(promocion.porcentaje_descuento) : '')
    setActivo(promocion?.activo ?? true)
    setSaving(false)
    setError('')
  }, [open, promocion])

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!nombre.trim() || !fechaInicio || !fechaFin || !descuento) {
      setError('Completa nombre, fechas y descuento para continuar.')
      return
    }

    if (fechaFin < fechaInicio) {
      setError('La fecha final debe ser igual o posterior a la fecha inicial.')
      return
    }

    const payload: PromocionPayload = {
      nombre: nombre.trim(),
      servicio_id: servicioId === '' ? null : Number(servicioId),
      fecha_inicio: fechaInicio,
      fecha_fin: fechaFin,
      porcentaje_descuento: Number(descuento),
      activo,
    }

    setSaving(true)

    try {
      if (promocion) {
        await promocionesApi.update(promocion.id, payload)
      } else {
        await promocionesApi.create(payload)
      }

      onSaved()
      onClose()
    } catch (caught) {
      setError(getApiError(caught))
    } finally {
      setSaving(false)
    }
  }

  const servicios: Servicio[] = catalogo.data?.servicios ?? []

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={promocion ? 'Editar promoción' : 'Nueva promoción'}
      description="Define un día (o rango de días) de oferta con su descuento."
      className="sm:max-w-xl"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Nombre" required>
          <Input
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            placeholder="Ej. Oferta fin de semana"
            required
          />
        </Field>

        <Field label="Servicio" hint="Vacío = aplica a todos los servicios.">
          <Select value={servicioId} onChange={(event) => setServicioId(Number(event.target.value))}>
            <option value="">Todos los servicios</option>
            {servicios.map((servicio) => (
              <option key={servicio.id} value={servicio.id}>
                {servicio.nombre} · {Number(servicio.precio)} Bs
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Desde" required>
            <Input
              type="date"
              value={fechaInicio}
              onChange={(event) => setFechaInicio(event.target.value)}
              required
            />
          </Field>
          <Field label="Hasta" required>
            <Input
              type="date"
              value={fechaFin}
              min={fechaInicio || undefined}
              onChange={(event) => setFechaFin(event.target.value)}
              required
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Descuento (%)" required>
            <Input
              type="number"
              min={1}
              max={100}
              step={0.01}
              value={descuento}
              onChange={(event) => setDescuento(event.target.value)}
              placeholder="20"
              required
            />
          </Field>
          <Field label="Estado">
            <label className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-coal px-3.5">
              <input
                type="checkbox"
                checked={activo}
                onChange={(event) => setActivo(event.target.checked)}
                className="size-4 accent-gold"
              />
              <span className="text-sm font-semibold text-cream">
                {activo ? 'Activa' : 'Inactiva'}
              </span>
            </label>
          </Field>
        </div>

        {error && <Alert tone="error">{error}</Alert>}

        <div className="flex gap-2 pt-1">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            className="flex-1"
            loading={saving}
            icon={<Tag className="size-4" />}
          >
            {promocion ? 'Guardar cambios' : 'Crear promoción'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
