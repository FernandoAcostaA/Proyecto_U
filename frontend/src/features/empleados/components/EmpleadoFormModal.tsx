import { Camera, RotateCcw, Trash2, UserCog } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Button } from '@/shared/components/Button'
import { Field, Input } from '@/shared/components/Field'
import { Modal } from '@/shared/components/Modal'
import {
  formatPhone,
  getInitials,
  isValidBoliviaPhone,
  normalizePhone,
  todayISO,
} from '@/shared/lib/format'
import type { Empleado, Servicio } from '@/shared/types'
import { empleadosApi, type EmpleadoPayload } from '@/features/empleados/api'

export function EmpleadoFormModal({
  open,
  empleado,
  servicios,
  onClose,
  onSaved,
}: {
  open: boolean
  empleado: Empleado | null
  servicios: Servicio[]
  onClose: () => void
  onSaved: (empleado: Empleado) => void
}) {
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [comision, setComision] = useState('')
  const [fechaIngreso, setFechaIngreso] = useState(todayISO())
  const [activo, setActivo] = useState(true)
  const [serviciosSeleccionados, setServiciosSeleccionados] = useState<number[]>([])
  const [foto, setFoto] = useState<File | null>(null)
  const [fotoPreview, setFotoPreview] = useState('')
  const [eliminarFoto, setEliminarFoto] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return

    setNombre(empleado?.nombre ?? '')
    setTelefono(formatPhone(empleado?.telefono))
    setComision(empleado?.comision_base ? String(empleado.comision_base) : '')
    setFechaIngreso(empleado?.fecha_ingreso ?? todayISO())
    setActivo(empleado?.activo ?? true)
    setServiciosSeleccionados(empleado?.servicios?.map((servicio) => servicio.id) ?? [])
    setFoto(null)
    setFotoPreview('')
    setEliminarFoto(false)
    setError('')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [open, empleado])

  useEffect(() => {
    if (!fotoPreview) return

    return () => URL.revokeObjectURL(fotoPreview)
  }, [fotoPreview])

  const toggleServicio = (id: number) => {
    setServiciosSeleccionados((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  const seleccionarFoto = (file: File | null) => {
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Selecciona una imagen JPG, PNG o WebP.')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    if (file.size > 4 * 1024 * 1024) {
      setError('La foto no puede superar los 4 MB.')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    setError('')
    setFoto(file)
    setEliminarFoto(false)
    setFotoPreview(URL.createObjectURL(file))
  }

  const quitarSeleccion = () => {
    setFoto(null)
    setFotoPreview('')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const alternarEliminarFoto = () => {
    if (foto) {
      quitarSeleccion()
      return
    }

    setEliminarFoto((current) => !current)
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (telefono.trim() && !isValidBoliviaPhone(telefono)) {
      setError('Ingresa un celular de Bolivia de 8 dígitos (ej. 78138207).')
      return
    }

    setSaving(true)

    try {
      const payload: EmpleadoPayload = {
        nombre: nombre.trim(),
        telefono: normalizePhone(telefono) || null,
        comision_base: comision.trim() ? Number(comision) : null,
        fecha_ingreso: fechaIngreso,
        activo,
        servicios: serviciosSeleccionados,
      }

      let saved = empleado
        ? await empleadosApi.update(empleado.id, payload)
        : await empleadosApi.create(payload)

      if (foto) {
        saved = await empleadosApi.uploadFoto(saved.id, foto)
      } else if (eliminarFoto) {
        saved = await empleadosApi.deleteFoto(saved.id)
      }

      onSaved(saved)
      onClose()
    } catch (caught) {
      setError(getApiError(caught))
    } finally {
      setSaving(false)
    }
  }

  const fotoVisible = eliminarFoto ? null : fotoPreview || empleado?.foto || null
  const puedeQuitarFoto = Boolean(foto || empleado?.foto)

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={empleado ? 'Editar empleado' : 'Nuevo empleado'}
      description={
        empleado
          ? 'Actualiza sus datos, servicios y estado de disponibilidad.'
          : 'Registra un barbero y define qué servicios puede atender.'
      }
      className="sm:max-w-2xl"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="rounded-xl border border-line/70 bg-ink/40 p-3.5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative h-24 w-24 shrink-0">
              {fotoVisible ? (
                <img
                  src={fotoVisible}
                  alt={nombre || 'Barbero'}
                  className="h-24 w-24 rounded-2xl border border-line object-cover"
                />
              ) : (
                <div className="grid h-24 w-24 place-items-center rounded-2xl border border-gold/20 bg-gradient-to-br from-gold/15 to-transparent">
                  <span className="font-display text-3xl tracking-wider text-gold-soft">
                    {getInitials(nombre || 'Barbero')}
                  </span>
                </div>
              )}
              <span className="absolute -right-1.5 -bottom-1.5 grid size-7 place-items-center rounded-full border border-line bg-smoke text-gold shadow-lg">
                <Camera className="size-3.5" />
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-cream">Foto del barbero</p>
                {foto && (
                  <span className="rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 text-[9px] font-bold tracking-wide text-gold-soft uppercase">
                    Nueva
                  </span>
                )}
                {eliminarFoto && (
                  <span className="rounded-full border border-danger/30 bg-danger/10 px-2 py-0.5 text-[9px] font-bold tracking-wide text-danger uppercase">
                    Se eliminará
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-muted">
                Se muestra en el catálogo público. JPG, PNG o WebP, máximo 4 MB.
              </p>

              <div className="mt-2.5 flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  icon={<Camera className="size-3.5" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Cambiar foto
                </Button>

                {puedeQuitarFoto && (
                  <Button
                    type="button"
                    size="sm"
                    variant={eliminarFoto ? 'outline' : 'danger'}
                    icon={
                      eliminarFoto ? (
                        <RotateCcw className="size-3.5" />
                      ) : (
                        <Trash2 className="size-3.5" />
                      )
                    }
                    onClick={alternarEliminarFoto}
                  >
                    {foto
                      ? 'Quitar selección'
                      : eliminarFoto
                        ? 'Deshacer'
                        : 'Eliminar foto'}
                  </Button>
                )}
              </div>

              <p className="mt-2 truncate text-[11px] text-muted">
                {foto
                  ? `${foto.name} · ${(foto.size / 1024 / 1024).toFixed(2)} MB`
                  : eliminarFoto
                    ? 'La foto se quitará al guardar los cambios.'
                    : 'Sin foto seleccionada.'}
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => seleccionarFoto(event.target.files?.[0] ?? null)}
                className="sr-only"
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre completo" required>
            <Input
              value={nombre}
              onChange={(event) => setNombre(event.target.value)}
              placeholder="Ej. Carlos Rojas"
              required
            />
          </Field>
          <Field label="WhatsApp" hint="Celular de Bolivia, 8 dígitos.">
            <Input
              type="tel"
              inputMode="tel"
              value={telefono}
              onChange={(event) => setTelefono(event.target.value)}
              placeholder="+591 78138207"
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Comisión %">
            <Input
              type="number"
              min={0}
              max={100}
              step={0.01}
              value={comision}
              onChange={(event) => setComision(event.target.value)}
              placeholder="35"
            />
          </Field>
          <Field label="Fecha de ingreso" required>
            <Input
              type="date"
              value={fechaIngreso}
              onChange={(event) => setFechaIngreso(event.target.value)}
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
                {activo ? 'Activo' : 'Inactivo'}
              </span>
            </label>
          </Field>
        </div>

        <Field label="Servicios que puede atender">
          <div className="grid gap-2 rounded-xl border border-line bg-ink/30 p-3 sm:grid-cols-2">
            {servicios.length === 0 ? (
              <p className="text-xs text-muted">No hay servicios registrados.</p>
            ) : (
              servicios.map((servicio) => (
                <label
                  key={servicio.id}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-muted transition hover:bg-white/5 hover:text-cream"
                >
                  <input
                    type="checkbox"
                    checked={serviciosSeleccionados.includes(servicio.id)}
                    onChange={() => toggleServicio(servicio.id)}
                    className="size-4 accent-gold"
                  />
                  <span className="min-w-0 flex-1 truncate">{servicio.nombre}</span>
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
            icon={<UserCog className="size-4" />}
          >
            {empleado ? 'Guardar cambios' : 'Crear empleado'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
