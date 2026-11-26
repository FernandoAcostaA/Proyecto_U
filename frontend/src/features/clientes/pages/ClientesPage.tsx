import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { Alert } from '@/shared/components/Alert'
import { Avatar } from '@/shared/components/Avatar'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { EmptyState } from '@/shared/components/EmptyState'
import { Input } from '@/shared/components/Field'
import { PageHeader } from '@/shared/components/PageHeader'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import { formatDate, formatPhone } from '@/shared/lib/format'
import type { Cliente } from '@/shared/types'
import { clientesApi } from '@/features/clientes/api'
import { ClienteFormModal } from '@/features/clientes/components/ClienteFormModal'

export function ClientesPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Cliente | null>(null)

  const clientes = useApiData(() => clientesApi.list(page), [page])
  const meta = clientes.data?.meta

  const filtered = (clientes.data?.data ?? []).filter((cliente) => {
    const query = search.trim().toLowerCase()
    return (
      !query ||
      [cliente.nombre, cliente.telefono, cliente.email]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    )
  })

  const openCreate = () => {
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (cliente: Cliente) => {
    setEditing(cliente)
    setModalOpen(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Relación con clientes"
        title="Clientes"
        description="Directorio de clientes, consentimiento de datos y frecuencia de visitas."
        actions={
          <Button size="sm" onClick={openCreate} icon={<UserPlus className="size-3.5" />}>
            Nuevo cliente
          </Button>
        }
      />

      {clientes.error && <Alert tone="error">{clientes.error}</Alert>}

      <Card className="p-3.5">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <Input
            placeholder="Buscar por nombre, teléfono o correo..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
          />
        </div>
      </Card>

      {clientes.loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="size-5" />}
          title="Sin clientes"
          description={
            search ? 'No hay clientes que coincidan con la búsqueda.' : 'Aún no hay clientes registrados.'
          }
          action={
            <Button size="sm" variant="outline" onClick={openCreate}>
              Registrar cliente
            </Button>
          }
        />
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line/70 bg-coal/60 text-[10px] tracking-[0.14em] text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-bold">Cliente</th>
                  <th className="px-4 py-3 font-bold">Contacto</th>
                  <th className="px-4 py-3 font-bold">Visitas</th>
                  <th className="px-4 py-3 font-bold">Consentimiento</th>
                  <th className="px-4 py-3 font-bold">Registro</th>
                  <th className="px-4 py-3 text-right font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {filtered.map((cliente) => (
                  <tr key={cliente.id} className="transition hover:bg-white/2">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={cliente.nombre} size="sm" />
                        <p className="font-bold text-cream">{cliente.nombre}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-cream">{formatPhone(cliente.telefono) || 'Sin teléfono'}</p>
                      <p className="text-xs text-muted">{cliente.email ?? 'Sin correo'}</p>
                    </td>
                    <td className="px-4 py-3.5 text-cream">{cliente.citas_count ?? 0}</td>
                    <td className="px-4 py-3.5">
                      {cliente.consentimiento_aceptado ? (
                        <Badge tone="success">
                          <ShieldCheck className="mr-1 size-3" />
                          Aceptado
                        </Badge>
                      ) : (
                        <Badge tone="danger">
                          <ShieldAlert className="mr-1 size-3" />
                          Pendiente
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted">
                      {cliente.created_at ? formatDate(cliente.created_at) : '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => openEdit(cliente)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-bold text-muted transition hover:border-gold/40 hover:text-gold"
                        >
                          <Pencil className="size-3.5" />
                          Editar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="space-y-3 md:hidden">
            {filtered.map((cliente) => (
              <Card key={cliente.id} className="p-4">
                <div className="flex items-start gap-3">
                  <Avatar name={cliente.nombre} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-cream">{cliente.nombre}</p>
                    <p className="truncate text-xs text-muted">{formatPhone(cliente.telefono) || 'Sin teléfono'}</p>
                    <p className="truncate text-xs text-muted">{cliente.email ?? 'Sin correo'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(cliente)}
                    className="grid size-8 place-items-center rounded-lg border border-line text-muted transition hover:border-gold/40 hover:text-gold"
                    aria-label={`Editar ${cliente.nombre}`}
                  >
                    <Pencil className="size-3.5" />
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-line/60 pt-3">
                  <span className="text-xs text-muted">{cliente.citas_count ?? 0} visitas</span>
                  {cliente.consentimiento_aceptado ? (
                    <Badge tone="success">Consentimiento OK</Badge>
                  ) : (
                    <Badge tone="danger">Sin consentimiento</Badge>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {meta && meta.last_page > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted">
                Mostrando {meta.from ?? 0}–{meta.to ?? 0} de {meta.total}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page <= 1}
                  className="grid size-9 place-items-center rounded-lg border border-line text-muted transition hover:border-gold/40 hover:text-cream disabled:opacity-40"
                  aria-label="Página anterior"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <span className="px-2 text-xs text-muted">
                  {page} / {meta.last_page}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.min(meta.last_page, current + 1))}
                  disabled={page >= meta.last_page}
                  className="grid size-9 place-items-center rounded-lg border border-line text-muted transition hover:border-gold/40 hover:text-cream disabled:opacity-40"
                  aria-label="Página siguiente"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <ClienteFormModal
        open={modalOpen}
        cliente={editing}
        onClose={() => setModalOpen(false)}
        onSaved={() => void clientes.reload()}
      />
    </div>
  )
}
