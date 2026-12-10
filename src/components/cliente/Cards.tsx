import { Check, CalendarClock, BadgeDollarSign, Smartphone, CalendarPlus, Lock, AlertTriangle, MapPin } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { modoIA, tarjetaActiva, useDemo } from '../../store/demoStore'
import { franjaLibre } from '../../logic/reserva'
import {
  DIAS, DIA_CITA, EQUIPOS, FRANJAS, OCUPADAS_OTROS, OCUPADAS_SABADO, PLANES,
} from '../../data/seed'
import { soles } from '../../logic/format'
import { EstadoCasoBadge } from '../common/Chips'
import type { Caso } from '../../types'

// ───────── Planes ─────────
export function PlanCards() {
  const activo = useDemo((s) => tarjetaActiva(s, 'plan'))
  const planId = useDemo((s) => s.planId)
  const elegir = useDemo((s) => s.elegirOpcion)
  return (
    <div className="flex gap-3 overflow-x-auto snap-x hide-scroll -mx-1 px-1 pb-1" role="list">
      {PLANES.map((p) => (
        <div key={p.id} role="listitem" className={`snap-start shrink-0 w-[210px] bg-white rounded-2xl border overflow-hidden ${planId === p.id ? 'border-naranja ring-2 ring-naranja/30' : 'border-[#E5E7EB]'}`}>
          <div className="p-3">
            <p className="text-[13px] font-bold text-marino">{p.nombre} <span className="text-txt2 font-normal">(ejemplo)</span></p>
            <p className="mt-1"><span className="text-2xl font-extrabold text-naranja">S/ {p.precioMensual.toFixed(2)}</span> <span className="text-xs text-txt2">/mes</span></p>
            <p className="text-xs text-txt2 mt-1">{p.datos}</p>
            <ul className="mt-2 space-y-1">
              {p.beneficios.map((b) => (
                <li key={b} className="flex gap-1.5 text-xs"><Check size={14} className="text-verde shrink-0 mt-[1px]" />{b}</li>
              ))}
            </ul>
          </div>
          <div className="bg-gray-100 px-3 py-2 text-[11px] text-gray-700 space-y-0.5">
            <p className="flex items-center gap-1.5"><CalendarClock size={13} /> Permanencia {p.permanenciaMeses} meses</p>
            <p className="flex items-center gap-1.5"><BadgeDollarSign size={13} /> Penalidad del equipo {soles(p.penalidadEquipo)}</p>
          </div>
          <div className="p-3 pt-2">
            <button disabled={!activo} onClick={() => elegir('plan', p.id)} className="btn-primary w-full">
              {planId === p.id ? 'Elegido' : 'Elegir este plan'}
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

// ───────── Checklist ─────────
export function Checklist() {
  const activo = useDemo((s) => tarjetaActiva(s, 'docs'))
  const docs = useDemo((s) => s.docs)
  const toggle = useDemo((s) => s.toggleDoc)
  const elegir = useDemo((s) => s.elegirOpcion)
  return (
    <div className="space-y-2">
      {docs.map((d) => (
        <button
          key={d.nombre} disabled={!activo} onClick={() => toggle(d.nombre)} role="checkbox" aria-checked={d.listo}
          className={`w-full flex items-center gap-3 rounded-xl border px-3 min-h-[48px] text-left text-sm ${d.listo ? 'bg-green-50 border-verde/50' : 'bg-white border-[#D1D5DB]'}`}
        >
          <span className={`h-6 w-6 rounded-md grid place-items-center border-2 shrink-0 ${d.listo ? 'bg-verde border-verde text-white' : 'border-gray-400'}`}>
            {d.listo && <Check size={16} />}
          </span>
          {d.nombre}
        </button>
      ))}
      {activo && <button className="btn-primary w-full" onClick={() => elegir('docs_ok', '')}>Listo</button>}
    </div>
  )
}

// ───────── Equipos ─────────
function Phone({ dim }: { dim?: boolean }) {
  return (
    <div className={`h-14 w-8 rounded-lg border-2 mx-auto ${dim ? 'border-gray-300 bg-gray-100' : 'border-marino bg-gradient-to-b from-sky-100 to-sky-200'} grid place-items-end justify-center pb-1`}>
      <span className="block h-1 w-3 rounded-full bg-gray-400/60" />
    </div>
  )
}
export function DevicePicker() {
  const activo = useDemo((s) => tarjetaActiva(s, 'equipo'))
  const equipoId = useDemo((s) => s.equipoId)
  const elegir = useDemo((s) => s.elegirOpcion)
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        {EQUIPOS.map((e) => (
          <button
            key={e.id} disabled={!activo} onClick={() => elegir('equipo', e.id)}
            className={`rounded-xl border bg-white p-2 text-center min-h-[44px] ${equipoId === e.id ? 'border-naranja ring-2 ring-naranja/30' : 'border-[#E5E7EB]'} disabled:opacity-70`}
          >
            <Phone dim={!e.stock} />
            <p className="text-[11px] font-bold text-marino mt-1 leading-tight">{e.nombre}</p>
            <p className="text-[10px] text-txt2">{e.detalle}</p>
            <p className="text-xs font-bold">{soles(e.precio)}</p>
            <p className={`text-[10px] font-semibold ${e.stock ? 'text-verde' : 'text-[#B45309]'}`}>{e.stock ? '● Con stock' : '● Sin stock'}</p>
          </button>
        ))}
      </div>
      <button disabled={!activo} onClick={() => elegir('equipo', 'chip')} className={`btn-secondary w-full ${equipoId === 'chip' ? '!border-naranja' : ''}`}>
        <Smartphone size={16} /> Solo el chip
      </button>
    </div>
  )
}

// ───────── Calendario ─────────
export function SlotPicker() {
  const activo = useDemo((s) => tarjetaActiva(s, 'franjas'))
  const ia = useDemo(modoIA)
  const hayCita = useDemo((s) => !!s.cita)
  const ahora = useDemo((s) => (s.diaChat === 'Hoy' ? s.reloj : undefined))
  const sel = useDemo((s) => s.slotSel)
  const setSel = useDemo((s) => s.setSlotSel)
  const reservar = useDemo((s) => s.reservarCita)
  const dia = sel?.dia ?? 'Jue 05'
  const ocupadas = dia === 'Sáb 07' ? OCUPADAS_SABADO : OCUPADAS_OTROS
  return (
    <div className="space-y-2">
      <div className="flex gap-1.5 overflow-x-auto hide-scroll" role="tablist" aria-label="Día">
        {DIAS.map((d) => (
          <button key={d} role="tab" aria-selected={dia === d} disabled={!activo} onClick={() => setSel({ dia: d, franja: '' })}
            className={`shrink-0 rounded-full px-3 min-h-[40px] text-xs font-semibold border ${dia === d ? 'bg-naranja text-white border-naranja' : 'bg-white border-[#D1D5DB]'}`}>
            {d}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-1.5 max-h-[170px] overflow-y-auto pr-1" data-slots>
        {FRANJAS.map((f) => {
          // En modo IA también se bloquean las franjas de hoy que ya pasaron (misma regla que las tools)
          const oc = ia ? !franjaLibre(dia, f, ahora) : ocupadas.includes(f.slice(0, 5))
          const on = sel?.franja === f
          return (
            <button key={f} data-franja={f} disabled={!activo || oc} onClick={() => setSel({ dia, franja: f })}
              aria-label={`${f}${oc ? ' ocupada' : ''}`}
              className={`rounded-lg border text-[11px] min-h-[36px] font-medium ${oc ? 'bg-gray-100 text-gray-400 line-through border-gray-200' : on ? 'bg-naranja text-white border-naranja' : 'bg-white border-[#D1D5DB]'}`}>
              {f}
            </button>
          )
        })}
      </div>
      {activo && (
        <button className="btn-primary w-full" disabled={!sel?.franja} onClick={() => sel?.franja && reservar(sel.dia, sel.franja)}>
          {ia && hayCita ? 'Cambiar a este horario' : 'Reservar'}
        </button>
      )}
    </div>
  )
}

// ───────── Ticket de cita ─────────
export function AppointmentTicket() {
  const cita = useDemo((s) => s.cita)
  const cliente = useDemo((s) => s.cliente)
  if (!cita) return null
  const plan = PLANES.find((p) => p.id === cita.planId)
  const eq = EQUIPOS.find((e) => e.id === cita.equipoId)
  return (
    <div className="rounded-2xl overflow-hidden bg-white border border-[#E5E7EB] text-sm">
      <div className="bg-naranja text-white px-4 py-2 font-bold">Tu cita</div>
      <div className="p-4 flex flex-col items-center gap-2">
        <div className="p-2 bg-white border rounded-xl"><QRCodeSVG value={`ENTEL-PN|${cita.id}|${cita.dia}|${cita.franja}`} size={132} /></div>
        <p className="text-xs text-txt2">Muestra este QR al llegar</p>
        <p className="font-bold text-marino text-base">{cita.dia} · {cita.franja}</p>
      </div>
      <dl className="px-4 pb-3 space-y-1 text-[13px]">
        <div className="flex justify-between gap-2"><dt className="text-txt2">Trámite</dt><dd className="font-semibold text-right">{cita.tramite === 'portabilidad_postpago' ? `Portabilidad desde ${cliente.operadorOrigen ?? '—'}` : 'Línea nueva postpago'}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-txt2">Plan</dt><dd className="font-semibold text-right">{plan?.nombre}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-txt2">Equipo separado</dt><dd className="font-semibold text-right">{eq ? `${eq.nombre} ✅` : cita.equipoId === 'pendiente' ? 'Lo eliges en tienda' : 'Solo chip'}</dd></div>
      </dl>
      <div className="px-4 pb-3 flex flex-wrap gap-1">
        {cita.documentos.map((d) => (
          <span key={d.nombre} className={`text-[11px] rounded-full px-2 py-0.5 border ${d.listo ? 'bg-green-50 border-verde/40 text-green-800' : 'bg-amber-50 border-ambar/50 text-amber-900'}`}>
            {d.listo ? '✓' : '!'} {d.nombre}
          </span>
        ))}
      </div>
      <p className="px-4 pb-3 text-[12px] text-txt2 flex gap-1.5"><MapPin size={14} className="shrink-0" /> Tienda Entel · CC Plaza Norte, Av. Alfredo Mendiola 1400</p>
      <div className="px-4 pb-4">
        <button className="btn-secondary w-full" onClick={() => undefined}><CalendarPlus size={16} /> Agregar a mi calendario</button>
      </div>
    </div>
  )
}

// ───────── Caso ─────────
export function CaseCard({ caso }: { caso: Caso }) {
  return (
    <div className="rounded-2xl bg-white border border-[#E5E7EB] border-l-4 !border-l-verde p-3 text-sm space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <p className="font-bold text-marino text-[13px]">Caso {caso.numero}</p>
        <EstadoCasoBadge e={caso.estado} />
      </div>
      <p>{caso.motivo}</p>
      <p className="text-[13px]"><span className="text-txt2">Responsable:</span> <strong>{caso.responsable}</strong></p>
      <p className="text-[13px]"><span className="text-txt2">Fecha comprometida:</span> <strong>{caso.fechaCompromiso}</strong></p>
      <p className="text-xs text-txt2 pt-1">Escribe tu número de caso cuando quieras saber cómo va.</p>
    </div>
  )
}

const PASOS_CASO: { e: Caso['estado']; t: string }[] = [
  { e: 'registrado', t: 'Registrado' }, { e: 'en_proceso', t: 'En proceso' },
  { e: 'resuelto', t: 'Resuelto' }, { e: 'cerrado', t: 'Confirmado por ti' },
]
const ORDEN = ['registrado', 'en_proceso', 'resuelto', 'cerrado']
export function CaseTimeline({ caso, asesor = false }: { caso: Caso; asesor?: boolean }) {
  const idx = ORDEN.indexOf(caso.estado)
  return (
    <ol className="space-y-0">
      {PASOS_CASO.map((p, i) => {
        const hecho = i < idx || (caso.estado === 'cerrado' && i === 3)
        const actual = i === idx && caso.estado !== 'cerrado'
        const fecha = [...caso.historial].reverse().find((h) => h.estado === p.e)?.fecha
        return (
          <li key={p.e} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className={`h-5 w-5 rounded-full grid place-items-center text-white text-[10px] shrink-0 ${hecho ? 'bg-verde' : actual ? 'bg-naranja ring-4 ring-naranja/20' : 'bg-gray-300'}`}>
                {hecho ? <Check size={12} /> : i + 1}
              </span>
              {i < 3 && <span className={`w-0.5 h-6 ${i < idx ? 'bg-verde' : 'bg-gray-300'}`} />}
            </div>
            <div className="pb-2 -mt-0.5">
              <p className={`text-[13px] ${actual ? 'font-bold text-marino' : hecho ? 'font-semibold' : 'text-txt2'}`}>{asesor && i === 3 ? 'Confirmado por el cliente' : p.t}</p>
              {(hecho || actual) && fecha && <p className="text-[11px] text-txt2">{fecha}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export { Lock, AlertTriangle, DIA_CITA }
