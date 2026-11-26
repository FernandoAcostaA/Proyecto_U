export interface DashboardData {
  tipo: string
  desde: string
  hasta: string
  citas: {
    pendientes: number
    hoy: number
    completadas_periodo: number
  }
  ventas: {
    imputado_periodo: number
    cobrado_periodo: number
  }
  comisiones: {
    pendiente: number
    pagado: number
  }
  clientes: {
    nuevos_periodo: number
  }
}
