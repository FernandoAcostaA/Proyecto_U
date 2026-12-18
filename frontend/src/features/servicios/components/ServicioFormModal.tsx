import { Scissors } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Button } from '@/shared/components/Button'
import { Field, Input, Textarea } from '@/shared/components/Field'
import { Modal } from '@/shared/components/Modal'
import { useApiData } from '@/shared/hooks/useApiData'
import type { Servicio } from '@/shared/types'
import { empleadosApi } from '@/features/empleados/api'
import { serviciosApi } from '@/features/servicios/api'
import type { ServicioPayload } from '@/features/servicios/types'

export function ServicioFormModal({
  open,
  servicio,
  onClose,
  onSaved,
}: {
  open: boolean
  servicio: Servicio | null
  onClose: () => void
  onSaved: () => void
}) {
  const empleados = useApiData(() => empleadosApi.list(), [open], open)

  const [nombre, setNombre] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [duracion, setDuracion] = useState('')
  const [precio, setPrecio] = useState('')
  const [comision, setComision] = useState('')
  const [barberos, setBarberos] = useState<number[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return

    setNombre(servicio?.nombre ?? '')
    setDescripcion(servicio?.descripcion ?? '')
    setDuracion(servicio ? String(servicio.duracion_min) : '')
    setPrecio(servicio ? String(servicio.precio) : '')
    setComision(
      servicio?.porcentaje_comision != null && Number(servicio.porcentaje_comision) > 0
        ? String(servicio.porcentaje_comision)
        : '',
    )
    setBarberos(servicio?.empleados?.map((empleado) => empleado.id) ?? [])
    setSaving(false)
    setError('')
  }, [open, servicio])

  const toggleBarbero = (id: number) => {
    setBarberos((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!nombre.trim() || !duracion || !precio) {
      setError('Completa nombre, duración y precio para continuar.')
      return
    }

    const payload: ServicioPayload = {
      nombre: nombre.trim(),
      descripcion: descripcion.trim() || null,
      duracion_min: Number(duracion),
      precio: Number(precio),
      porcentaje_comision: comision.trim() ? Number(comision) : null,
      empleados: barberos,
    }

    setSaving(true)

    try {
      if (servicio) {
        await serviciosApi.update(servicio.id, payload)
      } else {
        await serviciosApi.create(payload)
      }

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
      title={servicio ? 'Editar servicio' : 'Nuevo servicio'}
      description={
        servicio
          ? 'Actualiza los datos, la comisión y qué barberos pueden ofrecerlo.'
          : 'Registra un servicio, su comisión y los barberos que lo pueden atender.'
      }
      className="sm:max-w-2xl"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre" required>
            <Input
              value={nombre}
              onChange={(event) => setNombre(event.target.value)}
              placeholder="Ej. Corte de pelo"
              required
            />
          </Field>
          <Field label="Duración (minutos)" required>
            <Input
              type="number"
              min={5}
              max={1440}
              value={duracion}
              onChange={(event) => setDuracion(event.target.value)}
              placeholder="30"
              required
            />
          </Field>
        </div>

        <Field label="Descripción">
          <Textarea
            rows={3}
            value={descripcion}
            onChange={(event) => setDescripcion(event.target.value)}
            placeholder="Describe el servicio..."
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Precio (Bs)" required>
            <Input
              type="number"
              min={0}
              step={0.01}
              value={precio}
              onChange={(event) => setPrecio(event.target.value)}
              placeholder="50"
              required
            />
          </Field>
          <Field
            label="Comisión del barbero (%)"
            hint="Vacío = porcentaje global configurado en Comisiones."
          >
            <Input
              type="number"
              min={0}
              max={100}
              step={0.01}
              value={comision}
              onChange={(event) => setComision(event.target.value)}
              placeholder="85"
            />
          </Field>
        </div>

        <Field label="Barberos que ofrecen este servicio">
          <div className="grid gap-2 rounded-xl border border-line bg-ink/30 p-3 sm:grid-cols-2">
            {empleados.loading ? (
              <p className="text-xs text-muted">Cargando barberos...</p>
            ) : (empleados.data ?? []).length === 0 ? (
              <p className="text-xs text-muted">No hay barberos registrados.</p>
            ) : (
              (empleados.data ?? []).map((empleado) => (
                <label
                  key={empleado.id}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-muted transition hover:bg-white/5 hover:text-cream"
                >
                  <input
                    type="checkbox"
                    checked={barberos.includes(empleado.id)}
                    onChange={() => toggleBarbero(empleado.id)}
                    className="size-4 accent-gold"
                  />
                  <span className="min-w-0 flex-1 truncate">
                    {empleado.nombre}
                    {empleado.activo === false ? ' (inactivo)' : ''}
                  </span>
                </label>
              ))
            )}
          </div>
        </Field>

        {error && <Alert tone="error">{error}</Alert>}

        <div className="flex gap-2 pt-1">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            className="flex-1"
            loading={saving}
            icon={<Scissors className="size-4" />}
          >
            {servicio ? 'Guardar cambios' : 'Crear servicio'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
