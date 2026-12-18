import type { Promocion } from '@/shared/types'

/**
 * Promocion vigente para la fecha indicada (YYYY-MM-DD o ISO completo).
 * Prefiere la promocion especifica del servicio sobre la general.
 */
export function promocionVigente(
  promociones: Promocion[] | undefined | null,
  fecha: string,
  servicioId?: number,
): Promocion | null {
  if (!promociones?.length) return null

  const dia = fecha.slice(0, 10)

  const aplicables = promociones.filter(
    (promocion) =>
      promocion.activo !== false &&
      promocion.fecha_inicio <= dia &&
      promocion.fecha_fin >= dia &&
      (promocion.servicio_id == null || servicioId == null || promocion.servicio_id === servicioId),
  )

  if (aplicables.length === 0) return null

  const especifica = aplicables.find((promocion) => promocion.servicio_id != null)

  return especifica ?? aplicables[0]
}

/**
 * Precio con descuento aplicado, o null si no hay promocion vigente.
 */
export function precioConPromocion(
  precio: number | string,
  promocion: Promocion | null,
): number | null {
  if (!promocion) return null

  const base = Number(precio)
  const descuento = Number(promocion.porcentaje_descuento)

  if (!Number.isFinite(base) || !Number.isFinite(descuento)) return null

  return Math.round(base * (1 - descuento / 100) * 100) / 100
}
