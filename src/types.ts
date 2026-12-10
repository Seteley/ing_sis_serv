export type Tramite = 'portabilidad_postpago' | 'linea_nueva_postpago'
export type Operador = 'Claro' | 'Movistar' | 'Bitel'

export type Cliente = {
  id: string; nombre: string; edad: number
  dniMasked: string; lineaMasked: string
  operadorOrigen?: Operador
  textoLibreInicial?: string
}

export type Plan = {
  id: string; nombre: string; precioMensual: number
  datos: string; beneficios: string[]
  permanenciaMeses: number; penalidadEquipo: number
  cargosAdicionales: string[]; vigencia: string
}

export type Equipo = { id: string; nombre: string; detalle: string; precio: number; stock: boolean }

export type EstadoCita = 'reservada' | 'en_tienda' | 'en_atencion' | 'atendida'
export type CitaFila = {
  id: string; hora: string; cliente: string; tramite: string
  estado: EstadoCita; nueva?: boolean
}
export type Cita = {
  id: string; clienteId: string; tramite: Tramite
  dia: string; franja: string
  planId?: string; equipoId?: string | null
  documentos: { nombre: string; listo: boolean }[]
  estado: EstadoCita; modulo?: string; turnosAntes?: number
}

export type EstadoContrato = 'no_enviado' | 'enviado' | 'leido' | 'respondiendo' | 'confirmado'

export type EstadoCaso = 'registrado' | 'en_proceso' | 'resuelto' | 'cerrado'
export type Semaforo = 'verde' | 'ambar' | 'rojo'
export type Caso = {
  numero: string; clienteId: string; clienteNombre: string; motivo: string
  responsable: string; fechaCompromiso: string
  estado: EstadoCaso; historial: { estado: EstadoCaso; fecha: string }[]
  semaforo: Semaforo
}

export type Mensaje = {
  id: string; autor: 'cliente' | 'tienda'
  tipo: 'texto' | 'botones' | 'planes' | 'checklist' | 'equipos' | 'franjas'
    | 'ticket' | 'aviso' | 'contrato' | 'quiz' | 'caso' | 'estado_caso' | 'confirmar_caso' | 'turno'
  contenido: any
  hora: string; dia: string; esIA?: boolean
  /** Acción hecha con clic (o su resultado), para que el modelo la vea en el historial */
  accion?: string
}
export type MensajeNuevo = Omit<Mensaje, 'id' | 'hora' | 'dia'>
