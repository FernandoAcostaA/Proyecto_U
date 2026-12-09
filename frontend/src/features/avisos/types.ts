export interface Aviso {
  id: string
  tipo: string
  titulo: string
  mensaje: string
  cita_id: number | null
  cliente: string | null
  servicio: string | null
  empleado: string | null
  fecha_hora_inicio: string | null
  origen: string | null
  leida: boolean
  leida_en: string | null
  creada_en: string | null
}

export interface AvisosResponse {
  data: Aviso[]
  no_leidos: number
}

export interface AvisosNoLeidosResponse {
  no_leidos: number
}

export interface AvisoAccionResponse {
  message: string
  no_leidos: number
}
