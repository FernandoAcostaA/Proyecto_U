import { Alert } from '@/shared/components/Alert'
import { PageHeader } from '@/shared/components/PageHeader'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import { catalogoApi } from '@/features/catalogo/api'
import { ReservaForm } from '@/features/catalogo/components/ReservaForm'

export function NuevaReservaPage() {
  const { data, loading, error, reload } = useApiData(() => catalogoApi.getCatalogo(), [])

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nueva cita"
        title="Reserva tu próximo turno"
        description="Elige servicio, barbero y horario. Usaremos los datos de tu cuenta para confirmar la cita al instante."
      />

      {error && (
        <Alert tone="error">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void reload()}
              className="text-xs font-bold text-gold"
            >
              Reintentar
            </button>
          </div>
        </Alert>
      )}

      {loading && !data ? <Spinner /> : data ? <ReservaForm catalogo={data} /> : null}
    </div>
  )
}
