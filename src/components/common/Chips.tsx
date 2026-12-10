import type { ReactNode } from 'react'

export type ServicioId = 'S1' | 'S2' | 'S4' | 'S5'
const SERV: Record<ServicioId, { nombre: string; color: string }> = {
  S1: { nombre: 'Mi Turno', color: '#0E9488' },
  S2: { nombre: 'Recepción que te ubica', color: '#7C5CFC' },
  S4: { nombre: 'Contrato Claro', color: '#D9561A' },
  S5: { nombre: 'Mi Caso', color: '#1B8A5C' },
}

export function ServiceChip({ s, className = '' }: { s: ServicioId; className?: string }) {
  const { nombre, color } = SERV[s]
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${className}`}
      style={{ background: color + '1A', color, border: `1px solid ${color}55` }}
    >
      <span className="font-bold">{s}</span> · {nombre}
    </span>
  )
}

export function AiBadge({ className = '', title }: { className?: string; title?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full bg-turquesa/15 text-[#0E8F82] border border-turquesa/40 px-1.5 py-[1px] text-[10px] font-bold tracking-wide ${className}`}
      title={title ?? 'Respuesta simulada con reglas (sin IA real)'}
    >
      ✦ IA
    </span>
  )
}

export type Tono = 'gris' | 'azul' | 'verde' | 'ambar' | 'rojo' | 'naranja'
const TONOS: Record<Tono, string> = {
  gris: 'bg-gray-100 text-gray-600 border-gray-200',
  azul: 'bg-blue-50 text-blue-700 border-blue-200',
  verde: 'bg-green-50 text-green-700 border-green-200',
  ambar: 'bg-amber-50 text-amber-800 border-amber-300',
  rojo: 'bg-red-50 text-red-700 border-red-200',
  naranja: 'bg-orange-50 text-[#C2500F] border-orange-200',
}
export function StatusBadge({ tono, children }: { tono: Tono; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${TONOS[tono]}`}>
      {children}
    </span>
  )
}

import type { EstadoCita, EstadoCaso } from '../../types'
export function EstadoCitaBadge({ e }: { e: EstadoCita }) {
  const m: Record<EstadoCita, [Tono, string]> = {
    reservada: ['gris', 'Por llegar'], en_tienda: ['azul', 'En tienda'],
    en_atencion: ['naranja', 'En atención'], atendida: ['verde', 'Atendida'],
  }
  return <StatusBadge tono={m[e][0]}>{m[e][1]}</StatusBadge>
}
export function EstadoCasoBadge({ e }: { e: EstadoCaso }) {
  const m: Record<EstadoCaso, [Tono, string]> = {
    registrado: ['gris', 'Registrado'], en_proceso: ['azul', 'En proceso'],
    resuelto: ['ambar', 'Resuelto'], cerrado: ['verde', 'Cerrado'],
  }
  return <StatusBadge tono={m[e][0]}>{m[e][1]}</StatusBadge>
}

export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>,
      )}
    </>
  )
}
