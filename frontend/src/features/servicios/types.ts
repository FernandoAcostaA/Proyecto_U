export interface ServicioPayload {
  nombre: string
  descripcion?: string | null
  duracion_min: number
  precio: number
  porcentaje_comision?: number | null
  empleados?: number[]
}

export interface AjustesComision {
  comision_barbero_porcentaje: number
  comision_barberia_porcentaje: number
}
