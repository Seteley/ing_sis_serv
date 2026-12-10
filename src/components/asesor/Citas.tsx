import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Lock, QrCode, ScanLine, Send, UserRound, ClipboardList, PackageCheck, AlertTriangle, CircleCheck } from 'lucide-react'
import { useDemo } from '../../store/demoStore'
import { EQUIPOS, PLANES } from '../../data/seed'
import { notaAsesor } from '../../logic/advisorNote'
import { soles } from '../../logic/format'
import { AiBadge, EstadoCitaBadge, ServiceChip, StatusBadge } from '../common/Chips'
import { Flash } from '../common/Flash'
import { Modal } from '../common/Modal'

// ───────── Lista de citas ─────────
export function AppointmentList() {
  const citas = useDemo((s) => s.citas)
  const cita = useDemo((s) => s.cita)
  const flash = useDemo((s) => s.flash)
  const llamar = useDemo((s) => s.llamarCliente)
  const toast = useDemo((s) => s.toast)
  return (
    <section className="card overflow-hidden" aria-label="Citas de hoy">
      <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between">
        <h2 className="font-bold text-marino">Citas de hoy</h2>
        <span className="text-xs text-txt2">{citas.length} citas</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[520px]">
          <thead>
            <tr className="text-left text-xs text-txt2 bg-gray-50">
              {['Hora', 'Cliente', 'Trámite', 'Estado', 'Acción'].map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {citas.map((c) => {
              const carla = c.id === 'cita-carla'
              const siguiente = carla && c.estado === 'en_tienda' && (cita?.turnosAntes ?? 1) === 0
              return (
                <motion.tr
                  key={`${c.id}-${flash[c.id] ?? 0}`} data-cita={c.id}
                  initial={c.nueva ? { opacity: 0, x: -20 } : false} animate={{ opacity: 1, x: 0 }}
                  className={`border-t border-[#F0F0F0] ${flash[c.id] ? 'flash' : ''}`}
                >
                  <td className="px-3 py-2 font-semibold whitespace-nowrap">{c.hora}</td>
                  <td className="px-3 py-2">
                    {c.cliente} {c.nueva && <span className="ml-1 rounded bg-naranja text-white text-[10px] font-bold px-1.5 py-0.5">Nueva</span>}
                  </td>
                  <td className="px-3 py-2 text-txt2">{c.tramite}</td>
                  <td className="px-3 py-2"><EstadoCitaBadge e={c.estado} /></td>
                  <td className="px-3 py-2">
                    {c.estado === 'en_tienda' && carla ? (
                      <button className="btn-primary !min-h-[44px] !py-1" disabled={!siguiente} onClick={() => llamar(c.id)}>Llamar</button>
                    ) : (
                      <button className="btn-secondary !min-h-[44px] !py-1"
                        onClick={() => !carla && toast('Ficha de demostración: solo está cargada la de Carla')}>Ver ficha</button>
                    )}
                  </td>
                </motion.tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

// ───────── Escaneo de QR ─────────
export function QrScanDialog() {
  const open = useDemo((s) => s.qrOpen)
  const setUI = useDemo((s) => s.setUI)
  const citas = useDemo((s) => s.citas)
  const scan = useDemo((s) => s.qrScan)
  const escanear = useDemo((s) => s.escanearAnim)
  const cita = useDemo((s) => s.cita)
  const elegida = scan ? citas.find((c) => c.id === scan.id) : null
  return (
    <Modal open={open} onClose={() => !scan && setUI({ qrOpen: false })} title="Escanear QR de la cita">
      <div className="relative h-52 rounded-2xl bg-slate-900 overflow-hidden grid place-items-center mb-3">
        {[['top-3 left-3', 'border-t-4 border-l-4'], ['top-3 right-3', 'border-t-4 border-r-4'], ['bottom-3 left-3', 'border-b-4 border-l-4'], ['bottom-3 right-3', 'border-b-4 border-r-4']].map(([p, b]) => (
          <span key={p} className={`absolute h-8 w-8 border-turquesa rounded-sm ${p} ${b}`} />
        ))}
        {scan?.fase === 'ok' ? (
          <div className="text-center text-white px-4" data-scan-ok>
            <CircleCheck className="mx-auto text-verde mb-1" size={44} />
            <p className="font-bold">{elegida?.cliente}</p>
            <p className="text-sm text-white/80">Cita {elegida?.hora} · {elegida?.tramite.startsWith('Portabilidad') ? 'Portabilidad' : elegida?.tramite}</p>
          </div>
        ) : (
          <>
            <ScanLine className="text-white/30" size={64} />
            {scan?.fase === 'escaneando' && <span className="scanline" />}
            <p className="absolute bottom-3 text-[11px] text-white/60">{scan ? 'Leyendo código…' : 'Apunta al QR del cliente (simulado)'}</p>
          </>
        )}
      </div>
      <p className="text-xs font-semibold text-txt2 mb-1.5">QR de citas del día (clic para “escanear”)</p>
      <ul className="space-y-1.5 max-h-48 overflow-auto">
        {citas.map((c) => (
          <li key={c.id}>
            <button
              disabled={!!scan || c.estado !== 'reservada'} data-qr={c.id} onClick={() => escanear(c.id)}
              className="w-full flex items-center gap-3 rounded-xl border border-[#E5E7EB] px-3 min-h-[44px] text-left text-sm hover:bg-gray-50 disabled:opacity-50"
            >
              <QrCode size={20} className="text-marino" />
              <span className="flex-1"><strong>{c.hora}</strong> · {c.cliente}</span>
              <EstadoCitaBadge e={c.estado} />
            </button>
          </li>
        ))}
        {cita == null && <li className="text-xs text-txt2 px-1">Aún no hay citas nuevas reservadas desde el celular.</li>}
      </ul>
    </Modal>
  )
}

// ───────── Ficha ─────────
export function CaseFile() {
  const s = useDemo()
  const { cliente, cita } = s
  if (!cita) return null
  const plan = PLANES.find((p) => p.id === cita.planId)
  const eq = EQUIPOS.find((e) => e.id === cita.equipoId)
  const port = cita.tramite === 'portabilidad_postpago'
  const nota = notaAsesor(port ? cliente.operadorOrigen : undefined, plan?.id === 'p69', s.equipoSinStock, eq?.nombre ?? null)
  const estado = cita.estado === 'atendida' ? 'Atendida' : 'En atención'
  return (
    <Flash k="ficha" className="rounded-card">
      <section className="card p-4 space-y-3" aria-label="Ficha del caso">
        <div className="flex flex-wrap items-center gap-2">
          <div className="h-11 w-11 rounded-full bg-morado text-white grid place-items-center font-bold">CM</div>
          <div className="mr-auto">
            <h2 className="font-bold text-marino text-lg leading-tight">{cliente.nombre}</h2>
            <p className="text-xs text-txt2">Módulo 4 · Cita {cita.franja.split('–')[0]}</p>
          </div>
          <StatusBadge tono={cita.estado === 'atendida' ? 'verde' : 'naranja'}>{estado}</StatusBadge>
          <ServiceChip s="S2" />
        </div>
        <p className="rounded-lg bg-green-50 border border-verde/40 text-green-900 text-[13px] font-semibold px-3 py-2 flex gap-2">
          <Check size={16} className="shrink-0 mt-0.5" /> Caso registrado en la pre-atención: el cliente no necesita repetirlo
        </p>
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-[#E5E7EB] p-3 text-[13px] space-y-1">
            <p className="font-bold text-marino flex items-center gap-1.5"><UserRound size={15} /> Cliente</p>
            <p>{cliente.nombre}, {cliente.edad} años</p>
            <p className="text-txt2">DNI {cliente.dniMasked}</p>
            {port && <p className="text-txt2">Línea a portar {cliente.lineaMasked}</p>}
            {port && <p className="text-txt2">Operador de origen: <strong className="text-txt">{cliente.operadorOrigen}</strong></p>}
          </div>
          <div className="rounded-xl border border-[#E5E7EB] p-3 text-[13px] space-y-1">
            <p className="font-bold text-marino flex items-center gap-1.5"><ClipboardList size={15} /> Trámite y documentos</p>
            <p>{port ? 'Portabilidad postpago' : 'Línea nueva postpago'}</p>
            {cita.documentos.map((d) => (
              <p key={d.nombre} className={d.listo ? '' : 'text-[#B45309]'}>{d.listo ? '✅' : '⚠️'} {d.nombre}{!d.listo && <span className="text-xs"> · Dijo que lo traería</span>}</p>
            ))}
          </div>
          <div className="rounded-xl border border-[#E5E7EB] p-3 text-[13px] space-y-1">
            <p className="font-bold text-marino flex items-center gap-1.5"><PackageCheck size={15} /> Plan y equipo</p>
            <p><strong>{plan?.nombre}</strong> · S/ {plan?.precioMensual.toFixed(2)}/mes</p>
            <p className="text-txt2">Permanencia {plan?.permanenciaMeses} meses · Penalidad {soles(plan?.penalidadEquipo ?? 0)}</p>
            <p>{eq ? `${eq.nombre}, separado ✅` : cita.equipoId === 'pendiente' ? 'Equipo: lo elige en tienda' : 'Solo chip'}</p>
          </div>
        </div>
        <div className="rounded-xl bg-teal-50/70 border border-turquesa/30 p-3 text-[13px]">
          <p className="font-bold text-marino flex items-center gap-2 mb-1">Nota de la pre-atención <AiBadge /></p>
          <p>{nota}</p>
          {cliente.textoLibreInicial && <p className="mt-1.5 text-xs text-txt2">Lo que escribió: “{cliente.textoLibreInicial}”</p>}
        </div>
      </section>
    </Flash>
  )
}

// ───────── Contrato Claro ─────────
const ESTADOS: ['no_enviado' | 'enviado' | 'leido' | 'respondiendo' | 'confirmado', string][] = [
  ['no_enviado', 'No enviado'], ['enviado', 'Enviado'], ['leido', 'Leído'], ['respondiendo', 'Respondiendo'], ['confirmado', 'Confirmado'],
]
export function ContractTracker() {
  const c = useDemo((s) => s.contrato)
  const quizIdx = useDemo((s) => s.quizIdx)
  const enviar = useDemo((s) => s.enviarContrato)
  const cita = useDemo((s) => s.cita)
  if (!cita) return null
  const idx = ESTADOS.findIndex(([k]) => k === c.estado)
  return (
    <Flash k="contrato" className="rounded-card">
      <section className="card p-4 space-y-3" aria-label="Contrato Claro">
        <div className="flex items-center gap-2">
          <h2 className="font-bold text-marino mr-auto">Contrato Claro</h2>
          <ServiceChip s="S4" />
        </div>
        <ol className="grid grid-cols-5 gap-1" data-tracker>
          {ESTADOS.map(([k, t], i) => (
            <li key={k} className="text-center">
              <div className={`mx-auto h-7 w-7 rounded-full grid place-items-center text-xs font-bold ${i < idx || c.estado === 'confirmado' ? 'bg-verde text-white' : i === idx ? 'bg-naranja text-white ring-4 ring-naranja/20' : 'bg-gray-200 text-gray-500'}`}>
                {i < idx || c.estado === 'confirmado' ? <Check size={14} /> : i + 1}
              </div>
              <p className={`text-[11px] mt-1 leading-tight ${i === idx ? 'font-bold text-marino' : 'text-txt2'}`}>{t}</p>
              <p className="text-[10px] text-txt2 h-3">{c.horas[k] ?? ''}</p>
            </li>
          ))}
        </ol>
        {c.estado === 'respondiendo' && <p className="text-sm font-semibold text-[#C2500F]">Preguntas: {Math.min(quizIdx, 3)}/3 correctas…</p>}
        {c.estado === 'confirmado' && <p className="text-sm font-semibold text-verde">3/3 · Confirmado a las {c.horas.confirmado} ✅</p>}
        {c.dudas.length > 0 && (
          <ul className="space-y-1">
            {c.dudas.map((d, i) => (
              <li key={i} className={`text-xs rounded-md px-2 py-1 ${d.resuelta ? 'text-txt2 bg-gray-50' : 'bg-amber-50 text-amber-900 border border-ambar/40'}`}>
                Carla preguntó: {d.pregunta}{!d.resuelta && <strong> · Pendiente: respóndela antes de firmar</strong>}
              </li>
            ))}
          </ul>
        )}
        <button className={c.estado === 'no_enviado' ? 'btn-primary' : 'btn-secondary'} onClick={enviar} disabled={c.estado === 'confirmado'}>
          <Send size={16} /> {c.estado === 'no_enviado' ? 'Enviar resumen al cliente' : 'Reenviar'}
        </button>
      </section>
    </Flash>
  )
}

// ───────── Barra de acciones ─────────
export function ActionBar() {
  const cita = useDemo((s) => s.cita)
  const contrato = useDemo((s) => s.contrato)
  const venta = useDemo((s) => s.ventaCerrada)
  const casos = useDemo((s) => s.casos)
  const setUI = useDemo((s) => s.setUI)
  const abierto = useDemo((s) => s.cerrarOpen)
  const cerrar = useDemo((s) => s.cerrarVenta)
  const cliente = useDemo((s) => s.cliente)
  const planId = useDemo((s) => s.planId)
  const equipoId = useDemo((s) => s.equipoId)
  if (!cita || (cita.estado !== 'en_atencion' && cita.estado !== 'atendida')) return null
  const listo = contrato.estado === 'confirmado'
  const plan = PLANES.find((p) => p.id === planId)
  const eq = EQUIPOS.find((e) => e.id === equipoId)
  const yaCaso = casos.some((c) => c.numero === 'CASO-PN-2026-0147')
  return (
    <div className="shrink-0 border-t border-[#E5E7EB] bg-white px-4 py-3 flex flex-wrap items-center justify-end gap-3" data-actionbar>
      <button className="btn-secondary" disabled={yaCaso} onClick={() => setUI({ pendienteOpen: true })}>
        <AlertTriangle size={16} /> {yaCaso ? 'Pendiente registrado' : 'Registrar pendiente'}
      </button>
      <div className="flex flex-col items-end">
        <button
          key={listo ? 'on' : 'off'}
          className={`btn-primary ${listo && !venta ? 'pulso' : ''}`} disabled={!listo || venta}
          onClick={() => setUI({ cerrarOpen: true })}
        >
          {venta ? <><Check size={16} /> Venta cerrada</> : <>{!listo && <Lock size={16} />} Cerrar venta</>}
        </button>
        {!listo && <p className="text-[11px] text-txt2 mt-1">Se habilita cuando Carla confirme que entendió las condiciones</p>}
      </div>
      <Modal open={abierto} onClose={() => setUI({ cerrarOpen: false })} title="Cerrar venta">
        <p className="text-sm mb-4">¿Cerrar la venta de <strong>{cliente.nombre}</strong>? <br />{plan?.nombre} · {eq?.nombre ?? 'Solo chip'}</p>
        <div className="flex justify-end gap-2">
          <button className="btn-secondary" onClick={() => setUI({ cerrarOpen: false })}>Cancelar</button>
          <button className="btn-primary" onClick={cerrar}>Sí, cerrar venta</button>
        </div>
      </Modal>
    </div>
  )
}
