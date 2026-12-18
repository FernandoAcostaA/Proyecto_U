export const CANCELACION_HORAS_MINIMAS = 2

export const AVISO_CANCELACION = `Para agendar la cita, ten en cuenta que la cita no puede ser cancelada con menos de ${CANCELACION_HORAS_MINIMAS} horas de anticipación.`

export function puedeCancelarCita(fechaHoraInicio: string, now: number = Date.now()): boolean {
  const inicio = new Date(fechaHoraInicio).getTime()

  if (Number.isNaN(inicio)) return false

  return inicio - now >= CANCELACION_HORAS_MINIMAS * 60 * 60 * 1000
}
