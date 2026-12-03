import { KeyRound, ShieldCheck, UserPlus } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Button } from '@/shared/components/Button'
import { Field, Input, Select } from '@/shared/components/Field'
import { Modal } from '@/shared/components/Modal'
import { roleLabel } from '@/shared/lib/roles'
import type { Usuario } from '@/shared/types'
import { usuariosApi } from '@/features/usuarios/api'
import type { UsuarioOpciones, UsuarioPayload } from '@/features/usuarios/types'

export function UsuarioFormModal({
  open,
  usuario,
  opciones,
  currentUserId,
  onClose,
  onSaved,
}: {
  open: boolean
  usuario: Usuario | null
  opciones: UsuarioOpciones | null
  currentUserId?: number
  onClose: () => void
  onSaved: (usuario: Usuario) => void
}) {
  const [email, setEmail] = useState('')
  const [rolId, setRolId] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [empleadoId, setEmpleadoId] = useState('')
  const [clienteId, setClienteId] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const esEdicion = Boolean(usuario)
  const esMiCuenta = Boolean(usuario && currentUserId === usuario.id)

  const rolSeleccionado = opciones?.roles.find((rol) => rol.id === Number(rolId))
  const rolNombre = rolSeleccionado?.nombre

  const empleadosDisponibles = useMemo(
    () =>
      (opciones?.empleados ?? []).filter(
        (empleado) => !empleado.usuario_id || empleado.usuario_id === usuario?.id,
      ),
    [opciones, usuario?.id],
  )

  const clientesDisponibles = useMemo(
    () =>
      (opciones?.clientes ?? []).filter(
        (cliente) => !cliente.usuario_id || cliente.usuario_id === usuario?.id,
      ),
    [opciones, usuario?.id],
  )

  useEffect(() => {
    if (!open) return

    const rolInicial =
      usuario?.rol_id ??
      opciones?.roles.find((rol) => rol.nombre === 'trabajador')?.id ??
      opciones?.roles[0]?.id

    setEmail(usuario?.email ?? '')
    setRolId(rolInicial ? String(rolInicial) : '')
    setPassword('')
    setPasswordConfirmation('')
    setEmpleadoId(usuario?.empleado?.id ? String(usuario.empleado.id) : '')
    setClienteId(usuario?.cliente?.id ? String(usuario.cliente.id) : '')
    setError('')
  }, [open, usuario, opciones])

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!email.trim()) {
      setError('Ingresa el correo de acceso.')
      return
    }

    if (!rolId) {
      setError('Selecciona un rol para la cuenta.')
      return
    }

    if (!esEdicion && !password) {
      setError('Define una contraseña inicial.')
      return
    }

    if (password && password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }

    if (password !== passwordConfirmation) {
      setError('Las contraseñas no coinciden.')
      return
    }

    if (rolNombre === 'trabajador' && !empleadoId) {
      setError('Selecciona el barbero que usará esta cuenta.')
      return
    }

    if (rolNombre === 'cliente' && !clienteId) {
      setError('Selecciona el cliente que usará esta cuenta.')
      return
    }

    setSaving(true)

    try {
      const payload: UsuarioPayload = {
        email: email.trim(),
        rol_id: Number(rolId),
        ...(password
          ? {
              password,
              password_confirmation: passwordConfirmation,
            }
          : {}),
        ...(rolNombre === 'trabajador' && empleadoId
          ? { empleado_id: Number(empleadoId) }
          : {}),
        ...(rolNombre === 'cliente' && clienteId ? { cliente_id: Number(clienteId) } : {}),
      }

      const saved = usuario
        ? await usuariosApi.update(usuario.id, payload)
        : await usuariosApi.create(payload)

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
      title={usuario ? 'Editar usuario' : 'Nuevo usuario'}
      description="Crea credenciales y vincula la cuenta con un barbero, un cliente o un administrador."
      className="sm:max-w-2xl"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Correo de acceso" required>
            <Input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="usuario@blackhound.com"
              required
            />
          </Field>

          <Field
            label="Rol"
            required
            hint={esMiCuenta ? 'No puedes cambiar el rol de tu propia cuenta.' : undefined}
          >
            <Select
              value={rolId}
              onChange={(event) => setRolId(event.target.value)}
              disabled={esMiCuenta}
              required
            >
              <option value="">Selecciona un rol</option>
              {(opciones?.roles ?? []).map((rol) => (
                <option key={rol.id} value={rol.id}>
                  {roleLabel(rol.nombre)}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {rolSeleccionado?.descripcion && (
          <div className="flex items-start gap-2 rounded-xl border border-line/70 bg-ink/40 px-3.5 py-3 text-xs text-muted">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-gold" />
            <p>{rolSeleccionado.descripcion}</p>
          </div>
        )}

        {rolNombre === 'trabajador' && (
          <Field
            label="Barbero vinculado"
            required
            hint="La cuenta usará el nombre, la foto y la agenda de este barbero."
          >
            <Select
              value={empleadoId}
              onChange={(event) => setEmpleadoId(event.target.value)}
              required
            >
              <option value="">Selecciona un barbero</option>
              {empleadosDisponibles.length === 0 && (
                <option value="" disabled>
                  No hay barberos disponibles sin cuenta
                </option>
              )}
              {empleadosDisponibles.map((empleado) => (
                <option key={empleado.id} value={empleado.id}>
                  {empleado.nombre}
                  {empleado.activo === false ? ' (inactivo)' : ''}
                  {empleado.usuario_id === usuario?.id ? ' (actual)' : ''}
                </option>
              ))}
            </Select>
          </Field>
        )}

        {rolNombre === 'cliente' && (
          <Field
            label="Cliente vinculado"
            required
            hint="El cliente podrá consultar sus citas desde el portal."
          >
            <Select
              value={clienteId}
              onChange={(event) => setClienteId(event.target.value)}
              required
            >
              <option value="">Selecciona un cliente</option>
              {clientesDisponibles.length === 0 && (
                <option value="" disabled>
                  No hay clientes disponibles sin cuenta
                </option>
              )}
              {clientesDisponibles.map((cliente) => (
                <option key={cliente.id} value={cliente.id}>
                  {cliente.nombre} — {cliente.email ?? 'sin correo'}
                  {cliente.usuario_id === usuario?.id ? ' (actual)' : ''}
                </option>
              ))}
            </Select>
          </Field>
        )}

        {rolNombre === 'admin' && (
          <div className="flex items-start gap-2.5 rounded-xl border border-gold/25 bg-gold/10 px-3.5 py-3 text-xs text-gold-soft">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />
            <p>
              Los administradores tienen acceso total a la agenda, clientes, empleados, reportes y
              usuarios. Crea este tipo de cuenta solo para personal de confianza.
            </p>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={esEdicion ? 'Nueva contraseña' : 'Contraseña'}
            required={!esEdicion}
            hint={esEdicion ? 'Déjala vacía para conservar la contraseña actual.' : 'Mínimo 8 caracteres.'}
          >
            <Input
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={esEdicion ? 'Opcional' : 'Mínimo 8 caracteres'}
              required={!esEdicion}
            />
          </Field>

          <Field label="Confirmar contraseña" required={!esEdicion}>
            <Input
              type="password"
              autoComplete="new-password"
              value={passwordConfirmation}
              onChange={(event) => setPasswordConfirmation(event.target.value)}
              placeholder="Repite la contraseña"
              required={!esEdicion || Boolean(password)}
            />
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
            icon={
              usuario ? <KeyRound className="size-4" /> : <UserPlus className="size-4" />
            }
          >
            {usuario ? 'Guardar cambios' : 'Crear cuenta'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
