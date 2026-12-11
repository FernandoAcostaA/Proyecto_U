import { Send } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Alert } from '@/shared/components/Alert'
import { Button } from '@/shared/components/Button'
import { Field, Textarea } from '@/shared/components/Field'
import { StarRating } from '@/features/calificaciones/components/StarRating'
import type { CrearCalificacionPayload } from '@/features/calificaciones/types'

interface ValoresIniciales {
  estrellas?: number
  estrellas_barbero?: number
  estrellas_atencion?: number
  comentario?: string | null
}

export function CalificacionForm({
  initial,
  loading = false,
  error,
  submitLabel = 'Enviar calificación',
  onSubmit,
}: {
  initial?: ValoresIniciales
  loading?: boolean
  error?: string
  submitLabel?: string
  onSubmit: (payload: CrearCalificacionPayload) => Promise<void> | void
}) {
  const [estrellas, setEstrellas] = useState(initial?.estrellas ?? 0)
  const [estrellasBarbero, setEstrellasBarbero] = useState(initial?.estrellas_barbero ?? 0)
  const [estrellasAtencion, setEstrellasAtencion] = useState(initial?.estrellas_atencion ?? 0)
  const [comentario, setComentario] = useState(initial?.comentario ?? '')
  const [localError, setLocalError] = useState('')

  useEffect(() => {
    if (!initial) return

    setEstrellas(initial.estrellas ?? 0)
    setEstrellasBarbero(initial.estrellas_barbero ?? 0)
    setEstrellasAtencion(initial.estrellas_atencion ?? 0)
    setComentario(initial.comentario ?? '')
  }, [initial])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLocalError('')

    if (!estrellas || !estrellasBarbero || !estrellasAtencion) {
      setLocalError('Selecciona una puntuación para el servicio, el barbero y la atención.')
      return
    }

    await onSubmit({
      estrellas,
      estrellas_barbero: estrellasBarbero,
      estrellas_atencion: estrellasAtencion,
      comentario: comentario.trim() || undefined,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <RatingField
        label="El servicio"
        hint="Resultado del corte o tratamiento."
        value={estrellas}
        onChange={setEstrellas}
      />
      <RatingField
        label="El barbero"
        hint="Técnica, prolijidad y manejo del estilo."
        value={estrellasBarbero}
        onChange={setEstrellasBarbero}
      />
      <RatingField
        label="La atención"
        hint="Trato, puntualidad y experiencia durante la cita."
        value={estrellasAtencion}
        onChange={setEstrellasAtencion}
      />

      <Field label="Comentario" hint="Opcional, máximo 500 caracteres.">
        <Textarea
          value={comentario}
          onChange={(event) => setComentario(event.target.value)}
          maxLength={500}
          placeholder="Cuéntanos qué te pareció la experiencia..."
        />
      </Field>

      {(localError || error) && (
        <Alert tone="error" onClose={localError ? () => setLocalError('') : undefined}>
          {localError || error}
        </Alert>
      )}

      <Button
        type="submit"
        className="w-full"
        loading={loading}
        icon={<Send className="size-4" />}
      >
        {submitLabel}
      </Button>
    </form>
  )
}

function RatingField({
  label,
  hint,
  value,
  onChange,
}: {
  label: string
  hint: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <div className="rounded-xl border border-line/70 bg-ink/40 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-cream">{label}</p>
          <p className="mt-0.5 text-xs text-muted">{hint}</p>
        </div>
        <div className="flex items-center gap-3">
          <StarRating value={value} onChange={onChange} size="lg" label={label} />
          <span className="w-8 text-right text-xs font-bold text-muted">
            {value ? `${value}/5` : '—'}
          </span>
        </div>
      </div>
    </div>
  )
}
