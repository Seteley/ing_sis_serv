import type { Operador, Tramite } from '../types'

export function normalizar(t: string): string {
  return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
}

const PORT = ['pasar', 'pasarme', 'cambiar de operador', 'cambiarme', 'portar', 'portabilidad', 'mi numero',
  'mismo numero', 'sin perder mi numero', 'vengo de', 'traer mi numero']
const NUEVA = ['linea nueva', 'nueva linea', 'plan nuevo', 'nuevo numero', 'primera linea']

export type Intencion = { tramite: Tramite | null; operador?: Operador }

export function detectarOperador(t: string): Operador | undefined {
  const n = normalizar(t)
  if (n.includes('claro')) return 'Claro'
  if (n.includes('movistar')) return 'Movistar'
  if (n.includes('bitel')) return 'Bitel'
  return undefined
}

export function clasificar(texto: string): Intencion {
  const n = normalizar(texto)
  const operador = detectarOperador(n)
  if (NUEVA.some((k) => n.includes(k)) || /linea.*nueva|nueva.*linea/.test(n)) return { tramite: 'linea_nueva_postpago' }
  if (PORT.some((k) => n.includes(k))) return { tramite: 'portabilidad_postpago', operador }
  return { tramite: null, operador }
}
