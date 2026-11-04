import type { Cliente, Plan, Equipo, CitaFila, Caso } from '../types'

export const CLIENTE_INICIAL: Cliente = {
  id: 'c-carla', nombre: 'Carla Mendoza', edad: 32,
  dniMasked: '7****412', lineaMasked: '9** *** 412',
}

export const ASESOR = { nombre: 'Luis Paredes', modulo: 'Módulo 4', iniciales: 'LP' }

export const PLANES: Plan[] = [
  {
    id: 'p69', nombre: 'Plan Ilimitado 69.90', precioMensual: 69.9,
    datos: 'Datos ilimitados en redes y 40 GB de alta velocidad',
    beneficios: ['Llamadas ilimitadas', 'SMS ilimitados', 'Roaming en Sudamérica pagado por uso'],
    permanenciaMeses: 12, penalidadEquipo: 480,
    cargosAdicionales: ['Roaming', 'Servicios de terceros'], vigencia: 'Desde la activación',
  },
  {
    id: 'p49', nombre: 'Plan 49.90', precioMensual: 49.9,
    datos: '20 GB de alta velocidad',
    beneficios: ['Llamadas ilimitadas', 'SMS ilimitados', 'Redes sociales sin gastar datos'],
    permanenciaMeses: 12, penalidadEquipo: 380,
    cargosAdicionales: ['Roaming', 'Servicios de terceros'], vigencia: 'Desde la activación',
  },
]

export const EQUIPOS: Equipo[] = [
  { id: 'eqA', nombre: 'Smartphone A', detalle: '128 GB', precio: 299, stock: true },
  { id: 'eqB', nombre: 'Smartphone B', detalle: '256 GB', precio: 599, stock: false },
  { id: 'eqC', nombre: 'Smartphone C', detalle: '128 GB', precio: 399, stock: true },
]

export const DIAS = ['Jue 05', 'Vie 06', 'Sáb 07', 'Dom 08', 'Lun 09']
export const DIA_CITA = 'Sáb 07 nov'

const f2 = (x: number) => `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
export const FRANJAS: string[] = (() => {
  const out: string[] = []
  for (let m = 10 * 60; m < 22 * 60; m += 15) out.push(`${f2(m)}–${f2(m + 15)}`)
  return out
})()
export const OCUPADAS_SABADO = ['15:15', '15:30', '15:45', '16:15', '16:30', '17:00', '18:15']
export const OCUPADAS_OTROS = ['10:00', '12:30', '13:00', '17:45', '19:15']

export const CITAS_INICIALES: CitaFila[] = [
  { id: 'a1', hora: '15:15', cliente: 'Jorge Ríos', tramite: 'Línea nueva', estado: 'atendida' },
  { id: 'a2', hora: '15:30', cliente: 'María Salazar', tramite: 'Portabilidad desde Movistar', estado: 'atendida' },
  { id: 'a3', hora: '15:45', cliente: 'Pedro Vílchez', tramite: 'Portabilidad desde Bitel', estado: 'en_atencion' },
  { id: 'a4', hora: '16:15', cliente: 'Lucía Campos', tramite: 'Línea nueva', estado: 'reservada' },
  { id: 'a5', hora: '16:30', cliente: 'Raúl Gómez', tramite: 'Portabilidad desde Claro', estado: 'reservada' },
]

export const CASOS_INICIALES: Caso[] = [
  {
    numero: 'CASO-PN-2026-0139', clienteId: 'x1', clienteNombre: 'Ana Torres',
    motivo: 'Portabilidad de una segunda línea', responsable: 'Luis Paredes', fechaCompromiso: 'Lun 09 nov',
    estado: 'en_proceso', semaforo: 'verde',
    historial: [{ estado: 'registrado', fecha: 'Jue 05 nov' }, { estado: 'en_proceso', fecha: 'Vie 06 nov' }],
  },
  {
    numero: 'CASO-PN-2026-0142', clienteId: 'x2', clienteNombre: 'Diego Fuentes',
    motivo: 'Activación de servicio adicional', responsable: 'Rosa Quispe', fechaCompromiso: 'Dom 08 nov',
    estado: 'registrado', semaforo: 'ambar',
    historial: [{ estado: 'registrado', fecha: 'Vie 06 nov' }],
  },
  {
    numero: 'CASO-PN-2026-0144', clienteId: 'x3', clienteNombre: 'Marta Vega',
    motivo: 'Traslado de saldo de equipo financiado del operador anterior', responsable: 'Luis Paredes', fechaCompromiso: 'Jue 05 nov',
    estado: 'en_proceso', semaforo: 'rojo',
    historial: [{ estado: 'registrado', fecha: 'Lun 02 nov' }, { estado: 'en_proceso', fecha: 'Mar 03 nov' }],
  },
]

export const NUMERO_CASO_CARLA = 'CASO-PN-2026-0147'
export const MOTIVOS_CASO = [
  'Traslado de saldo de equipo financiado del operador anterior',
  'Portabilidad de una segunda línea',
  'Activación de servicio adicional',
]

export const DOCS_PORTABILIDAD = ['DNI vigente', 'Número de la línea que vas a traer', 'Un correo electrónico']
export const DOCS_LINEA_NUEVA = ['DNI vigente', 'Un correo electrónico']

export const TURNOS_ANTES = 2

export const QUIZ = [
  {
    pregunta: '¿Cuántos meses de permanencia tiene tu plan?',
    opciones: ['6 meses', '12 meses', '18 meses'], correcta: 1,
    explicacion: 'Recuerda: tu permanencia es de 12 meses.',
  },
  {
    pregunta: 'Si te vas antes de tiempo, ¿qué pagas?',
    opciones: ['Nada', 'Lo que falte del equipo (hasta S/ {pen})', 'Un mes de plan'], correcta: 1,
    explicacion: 'Recuerda: si te vas antes, pagas lo que falte del equipo (hasta S/ {pen}).',
  },
  {
    pregunta: '¿Qué puede hacer que tu recibo suba?',
    opciones: ['Nada, siempre es igual', 'Usar roaming o servicios de terceros', 'Llamar a otros operadores'], correcta: 1,
    explicacion: 'Recuerda: tu recibo puede subir si usas roaming o servicios de terceros.',
  },
]
