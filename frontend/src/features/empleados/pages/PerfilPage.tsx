import { Camera, Save, Scissors, Trash2, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Avatar } from '@/shared/components/Avatar'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { Field, Input } from '@/shared/components/Field'
import { PageHeader } from '@/shared/components/PageHeader'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import { formatDate, formatPhone } from '@/shared/lib/format'
import type { Empleado } from '@/shared/types'
import { StarRating } from '@/features/calificaciones/components/StarRating'
import { empleadosApi } from '@/features/empleados/api'

export function PerfilPage() {
  const perfil = useApiData(() => empleadosApi.miPerfil(), [])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const subirFoto = async (file: File | undefined) => {
    if (!file) return

    setUploading(true)
    setError('')

    try {
      await empleadosApi.uploadMiFoto(file)
      await perfil.reload()
    } catch (caught) {
      setError(getApiError(caught))
    } finally {
      setUploading(false)
    }
  }

  const eliminarFoto = async () => {
    setUploading(true)
    setError('')

    try {
      await empleadosApi.deleteMiFoto()
      await perfil.reload()
    } catch (caught) {
      setError(getApiError(caught))
    } finally {
      setUploading(false)
    }
  }

  const empleado = perfil.data

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Mi cuenta"
        title="Mi perfil"
        description="Actualiza tus datos y tu foto para que tus clientes te reconozcan al reservar."
      />

      {perfil.error && <Alert tone="error">{perfil.error}</Alert>}
      {error && <Alert tone="error" onClose={() => setError('')}>{error}</Alert>}

      {perfil.loading && !empleado ? (
        <Spinner />
      ) : empleado ? (
        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <Card className="p-6">
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              <div className="relative">
                <Avatar name={empleado.nombre} src={empleado.foto} size="xl" />
                <span className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full border border-line bg-coal text-gold">
                  <Camera className="size-4" />
                </span>
              </div>
              <div className="min-w-0 flex-1 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <h2 className="font-display text-3xl tracking-wide text-cream">{empleado.nombre}</h2>
                  <Badge tone={empleado.activo === false ? 'danger' : 'success'}>
                    {empleado.activo === false ? 'Inactivo' : 'Activo'}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {formatPhone(empleado.telefono) || 'Sin WhatsApp registrado'}
                </p>
                <div className="mt-1.5 flex items-center justify-center gap-2 sm:justify-start">
                  <StarRating value={empleado.calificacion_promedio ?? 0} size="sm" />
                  <span className="text-xs text-muted">
                    {empleado.calificacion_promedio
                      ? `${empleado.calificacion_promedio.toFixed(1)} · ${empleado.total_calificaciones ?? 0} calificaciones`
                      : 'Aún sin calificaciones'}
                  </span>
                </div>
                {(empleado.total_calificaciones ?? 0) > 0 && (
                  <p className="mt-1 text-[11px] text-muted">
                    Barbero {empleado.calificacion_barbero_promedio?.toFixed(1) ?? '—'} · Atención{' '}
                    {empleado.calificacion_atencion_promedio?.toFixed(1) ?? '—'}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                  <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-ink transition hover:bg-gold-soft">
                    <Camera className="size-3.5" />
                    {uploading ? 'Guardando...' : 'Cambiar foto'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploading}
                      onChange={(event) => {
                        void subirFoto(event.target.files?.[0])
                        event.target.value = ''
                      }}
                      className="sr-only"
                    />
                  </label>
                  {empleado.foto && (
                    <Button
                      size="sm"
                      variant="danger"
                      loading={uploading}
                      onClick={() => void eliminarFoto()}
                      icon={<Trash2 className="size-3.5" />}
                    >
                      Quitar foto
                    </Button>
                  )}
                </div>
                <p className="mt-3 text-[11px] text-muted/80">
                  JPG, PNG o WebP. Máximo 4 MB. La foto se muestra en el catálogo público.
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="flex items-center gap-2 font-display text-2xl tracking-wide text-cream">
              <UserRound className="size-5 text-gold" />
              Datos del barbero
            </h3>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-3">
                <dt className="text-muted">Fecha de ingreso</dt>
                <dd className="font-semibold text-cream">
                  {empleado.fecha_ingreso ? formatDate(empleado.fecha_ingreso, true) : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-3">
                <dt className="text-muted">Comisión base</dt>
                <dd className="font-semibold text-cream">
                  {empleado.comision_base != null ? `${empleado.comision_base}%` : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Servicios</dt>
                <dd className="font-semibold text-cream">{empleado.servicios?.length ?? 0}</dd>
              </div>
            </dl>

            <div className="mt-5 rounded-xl border border-line/70 bg-ink/40 p-3.5">
              <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-gold uppercase">
                <Scissors className="size-3.5" />
                Servicios asignados
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {empleado.servicios?.length ? (
                  empleado.servicios.map((servicio) => (
                    <Badge key={servicio.id} tone="gold">
                      {servicio.nombre}
                    </Badge>
                  ))
                ) : (
                  <p className="text-xs text-muted">El administrador aún no asignó servicios.</p>
                )}
              </div>
            </div>

            <DatosForm key={empleado.id} empleado={empleado} onSaved={() => perfil.reload()} />
          </Card>
        </div>
      ) : null}
    </div>
  )
}

function DatosForm({
  empleado,
  onSaved,
}: {
  empleado: Empleado
  onSaved: () => Promise<unknown>
}) {
  const [nombre, setNombre] = useState(empleado.nombre)
  const [telefono, setTelefono] = useState(empleado.telefono ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSaved(false)
    setSaving(true)

    try {
      await empleadosApi.updateMiPerfil({
        nombre: nombre.trim(),
        telefono: telefono.trim() || null,
      })
      await onSaved()
      setSaved(true)
    } catch (caught) {
      setError(getApiError(caught))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-5 space-y-3 border-t border-line/60 pt-5">
      <p className="text-[11px] font-bold tracking-[0.18em] text-gold uppercase">Editar datos</p>

      <Field label="Nombre" required>
        <Input value={nombre} onChange={(event) => setNombre(event.target.value)} required />
      </Field>

      <Field label="WhatsApp" hint="Celular de Bolivia, 8 dígitos. Ej. +591 78138207">
        <Input
          type="tel"
          inputMode="tel"
          placeholder="+591 78138207"
          value={telefono}
          onChange={(event) => setTelefono(event.target.value)}
        />
      </Field>

      {error && <Alert tone="error">{error}</Alert>}
      {saved && <Alert tone="success">Datos actualizados correctamente.</Alert>}

      <Button
        type="submit"
        size="sm"
        loading={saving}
        icon={<Save className="size-3.5" />}
        className="w-full"
      >
        Guardar cambios
      </Button>
    </form>
  )
}
