import { UserPlus } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Button } from '@/shared/components/Button'
import { Field, Input } from '@/shared/components/Field'
import { Modal } from '@/shared/components/Modal'
import {
  formatPhone,
  isValidBoliviaPhone,
  normalizePhone,
} from '@/shared/lib/format'
import type { Cliente } from '@/shared/types'
import { clientesApi } from '@/features/clientes/api'

export function ClienteFormModal({
  open,
  cliente,
  onClose,
  onSaved,
}: {
  open: boolean
  cliente: Cliente | null
  onClose: () => void
  onSaved: (cliente: Cliente) => void
}) {
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [email, setEmail] = useState('')
  const [consentimiento, setConsentimiento] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return

    setNombre(cliente?.nombre ?? '')
    setTelefono(formatPhone(cliente?.telefono))
    setEmail(cliente?.email ?? '')
    setConsentimiento(cliente?.consentimiento_aceptado ?? false)
    setError('')
  }, [open, cliente])

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!consentimiento) {
      setError('El cliente debe aceptar el tratamiento de datos personales.')
      return
    }

    if (telefono.trim() && !isValidBoliviaPhone(telefono)) {
      setError('Ingresa un celular de Bolivia de 8 dígitos (ej. 78138207).')
      return
    }

    setSaving(true)

    try {
      const payload = {
        nombre: nombre.trim(),
        telefono: normalizePhone(telefono) || null,
        email: email.trim() || undefined,
        ...(consentimiento ? { consentimiento: true } : {}),
      }
      const saved = cliente
        ? await clientesApi.update(cliente.id, payload)
        : await clientesApi.create(payload)
      onSaved(saved)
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
      title={cliente ? 'Editar cliente' : 'Nuevo cliente'}
      description={
        cliente
          ? 'Actualiza los datos de contacto del cliente.'
          : 'Registra un cliente y deja constancia de su consentimiento.'
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Nombre completo" required>
          <Input
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            placeholder="Ej. Ana Pérez"
            required
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="WhatsApp" hint="Celular de Bolivia, 8 dígitos.">
            <Input
              type="tel"
              inputMode="tel"
              value={telefono}
              onChange={(event) => setTelefono(event.target.value)}
              placeholder="+591 78138207"
            />
          </Field>
          <Field label="Correo">
            <Input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="cliente@correo.com"
            />
          </Field>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-ink/40 p-3.5">
          <input
            type="checkbox"
            checked={consentimiento}
            onChange={(event) => setConsentimiento(event.target.checked)}
            className="mt-0.5 size-4 accent-gold"
            disabled={Boolean(cliente?.consentimiento_aceptado)}
          />
          <span className="text-xs leading-relaxed text-muted">
            El cliente acepta el tratamiento de sus datos personales para la gestión de citas y
            comunicaciones relacionadas.
          </span>
        </label>

        {error && <Alert tone="error">{error}</Alert>}

        <div className="flex gap-2 pt-1">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" className="flex-1" loading={saving} icon={<UserPlus className="size-4" />}>
            {cliente ? 'Guardar cambios' : 'Crear cliente'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
