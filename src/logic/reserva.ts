// Estado del trámite "por datos": qué se sabe, qué falta y qué es válido.
// Funciones puras (sin React ni Zustand) que usan las tools de la IA, las tarjetas y el respaldo.
import type { Cita, Operador, Tramite } from '../types'
import type { ChatPaso } from '../store/demoStore'
import {
  DIAS, DOCS_LINEA_NUEVA, DOCS_PORTABILIDAD, EQUIPOS, FRANJAS, OCUPADAS_OTROS, OCUPADAS_SABADO, PLANES,
} from '../data/seed'
import { normalizar } from './intent'

export type Campo = 'tramite' | 'operador' | 'plan' | 'equipo' | 'horario'

export type DatosReserva = {
  tramite: Tramite | null
  operador?: Operador
  planId: string | null
  /** id de EQUIPOS, 'chip', 'pendiente' (lo decide en tienda) o null (aún no dice) */
  equipoId: string | null
  slotSel: { dia: string; franja: string } | null
  cita: Cita | null
}

/** Día simulado del prototipo: "Hoy" es el primer día de la agenda. */
export const HOY = DIAS[0]
export const FECHA_HOY_TEXTO = 'jueves 05 de noviembre de 2026'

export const docsDe = (tr: Tramite) => (tr === 'linea_nueva_postpago' ? DOCS_LINEA_NUEVA : DOCS_PORTABILIDAD)

export const citaModificable = (c: Cita | null) => !c || c.estado === 'reservada'

/** Lo que falta para poder reservar (en el orden en que conviene preguntarlo). */
export function faltantes(d: DatosReserva): Campo[] {
  const f: Campo[] = []
  if (!d.tramite) f.push('tramite')
  if (d.tramite === 'portabilidad_postpago' && !d.operador) f.push('operador')
  if (!d.planId) f.push('plan')
  if (d.equipoId === null) f.push('equipo')
  if (!d.cita && !d.slotSel?.franja) f.push('horario')
  return f
}

/** Paso de la UI calculado a partir de los datos (no bloquea acciones; solo orienta). */
export function derivarPaso(d: DatosReserva, actual: ChatPaso): ChatPaso {
  if (actual === 'c6' || actual === 'c7' || actual === 'c8') return actual
  if (d.cita) return 'c5_done'
  if (!d.tramite) return 'c0'
  if (d.tramite === 'portabilidad_postpago' && !d.operador) return 'c1_op'
  if (!d.planId) return 'c2'
  if (d.equipoId === null) return 'c4'
  return 'c5'
}

// ───────── validadores ─────────
export const planValido = (id: string) => PLANES.find((p) => p.id === id) ?? null
export const equipoValido = (id: string) => EQUIPOS.find((e) => e.id === id) ?? null

const minutos = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export function ocupadasDe(dia: string) {
  return dia === 'Sáb 07' ? OCUPADAS_SABADO : OCUPADAS_OTROS
}

/** ¿La franja existe, no está ocupada y (si es hoy) no ha pasado? `ahora` en minutos del día simulado. */
export function franjaLibre(dia: string, franja: string, ahora?: number): boolean {
  if (!DIAS.includes(dia) || !FRANJAS.includes(franja)) return false
  if (ocupadasDe(dia).includes(franja.slice(0, 5))) return false
  if (dia === HOY && ahora != null && minutos(franja.slice(0, 5)) < ahora + 15) return false
  return true
}

export function franjasLibres(dia: string, ahora?: number): string[] {
  return FRANJAS.filter((f) => franjaLibre(dia, f, ahora))
}

/** Agrupa franjas libres para que el modelo las resuma sin listar 40 horarios. */
export function resumenFranjas(dia: string, ahora?: number) {
  const libres = franjasLibres(dia, ahora)
  const tramo = (a: number, b: number) =>
    libres.filter((f) => { const m = minutos(f.slice(0, 5)); return m >= a && m < b })
  return {
    dia,
    manana: tramo(10 * 60, 12 * 60),
    tarde: tramo(12 * 60, 18 * 60),
    noche: tramo(18 * 60, 22 * 60),
    ocupadas: ocupadasDe(dia),
  }
}

// ───────── normalizadores de texto libre (lo que diga el modelo o el cliente) ─────────
const DIAS_CLAVE: [string, string[]][] = [
  ['Jue 05', ['jue', 'jueves', '05', '5']],
  ['Vie 06', ['vie', 'viernes', '06', '6']],
  ['Sáb 07', ['sab', 'sabado', '07', '7']],
  ['Dom 08', ['dom', 'domingo', '08', '8']],
  ['Lun 09', ['lun', 'lunes', '09', '9']],
]

export function normalizarDia(raw: string): string | null {
  const n = normalizar(raw).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!n) return null
  const exacto = DIAS.find((d) => normalizar(d) === n)
  if (exacto) return exacto
  const palabras = n.split(' ')
  // Primero el nombre o número del día ("sábado en la mañana" es sábado, no "mañana")
  for (const [dia, claves] of DIAS_CLAVE) {
    if (claves.some((k) => palabras.includes(k))) return dia
  }
  if (n.includes('pasado manana')) return 'Sáb 07'
  if (palabras.includes('hoy')) return 'Jue 05'
  if (palabras.includes('manana')) return 'Vie 06'
  return null
}

/** Acepta "16:00", "4pm", "4:30 pm", "16h", "16:00-16:15", "16:00–16:15". */
export function normalizarFranja(raw: string): string | null {
  const n = normalizar(raw).replace(/\s+/g, ' ')
  const m = n.match(/(\d{1,2})(?:[:h.](\d{2}))?\s*(a\.?\s?m\.?|p\.?\s?m\.?)?/)
  if (!m) return null
  let h = Number(m[1])
  const min = m[2] ? Number(m[2]) : 0
  const sufijo = m[3]?.replace(/[.\s]/g, '')
  if (sufijo === 'pm' && h < 12) h += 12
  else if (sufijo === 'am' && h === 12) h = 0
  else if (!sufijo && h >= 1 && h <= 9) h += 12 // "a las 4" en una tienda que abre de 10 a 22 → 16:00
  const inicio = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
  return FRANJAS.find((f) => f.startsWith(inicio)) ?? null
}

/** Limpia texto que viene del modelo antes de mostrarlo o compararlo. */
export function sanear(raw: unknown, max = 200): string {
  return String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}
