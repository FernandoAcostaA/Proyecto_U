export type Rol = 'admin' | 'trabajador' | 'cliente'

export type EstadoCita =
  | 'pendiente'
  | 'pendiente_verificacion'
  | 'confirmada'
  | 'completada'
  | 'cancelada'
  | 'no_asistio'

export interface Cliente {
  id: number
  nombre: string
  telefono: string | null
  email: string | null
  consentimiento_aceptado: boolean
  consentimiento_en: string | null
  consentimiento_version: string | null
  citas_count?: number
  created_at: string | null
}

export interface Usuario {
  id: number
  email: string
  email_verified: boolean
  email_verified_at?: string | null
  rol_id: number
  rol: Rol
  rol_descripcion?: string | null
  cliente?: Cliente | null
  empleado?: Empleado | null
  created_at?: string | null
}

export interface Horario {
  id: number
  empleado_id: number
  dia_semana: number
  dia: string
  hora_inicio: string
  hora_fin: string
}

export interface Empleado {
  id: number
  usuario_id: number | null
  nombre: string
  telefono?: string | null
  foto: string | null
  comision_base?: number | string | null
  fecha_ingreso?: string | null
  activo?: boolean
  calificacion_promedio: number | null
  calificacion_barbero_promedio?: number | null
  calificacion_atencion_promedio?: number | null
  total_calificaciones: number | null
  servicios?: Servicio[]
  horarios?: Horario[]
  created_at?: string | null
}

export interface Servicio {
  id: number
  nombre: string
  descripcion: string | null
  duracion_min: number
  precio: number | string
  imagen?: string | null
  imagen_url: string | null
  porcentaje_comision?: number | string | null
  calificacion_promedio: number | null
  total_calificaciones: number | null
  empleados?: Empleado[]
  promociones?: Promocion[]
  created_at?: string | null
}

export interface Promocion {
  id: number
  nombre: string
  servicio_id?: number | null
  servicio?: Servicio | null
  fecha_inicio: string
  fecha_fin: string
  porcentaje_descuento: number | string
  activo: boolean
  created_at?: string | null
}

export interface TipoCorte {
  id: number
  nombre: string
  descripcion: string | null
  imagen: string | null
  activo: boolean
  created_at?: string | null
}

export interface Cita {
  id: number
  cliente?: Cliente
  empleado?: Empleado
  servicio?: Servicio
  tipo_corte?: TipoCorte | null
  fecha_hora_inicio: string
  fecha_hora_fin: string
  estado: EstadoCita
  calificacion?: Record<string, unknown> | null
  calificacion_token?: string | null
  enlace_calificacion?: string | null
  created_at?: string | null
}

export interface Paginated<T> {
  data: T[]
  links?: Record<string, string | null>
  meta?: {
    current_page: number
    last_page: number
    per_page: number
    total: number
    from: number | null
    to: number | null
  }
}

export interface ApiMessage {
  message: string
}

export interface Disponibilidad {
  servicio: Servicio
  fecha: string
  empleados_disponibles: Array<{
    empleado: Empleado
    horarios_libres: {
      bloques_libres: Array<{ inicio: string; fin: string }>
      turnos: string[]
      turnos_ocupados?: string[]
    }
  }>
}

export interface Catalogo {
  negocio: { nombre: string }
  tipos_corte: TipoCorte[]
  servicios: Servicio[]
  barberos: Empleado[]
}
