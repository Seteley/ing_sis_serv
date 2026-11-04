import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CalendarDays, FolderOpen, PanelLeftClose, PanelLeftOpen, QrCode, X } from 'lucide-react'
import { useDemo } from '../../store/demoStore'
import { ASESOR, MOTIVOS_CASO, NUMERO_CASO_CARLA } from '../../data/seed'
import { fmtFecha } from '../../logic/format'
import { EstadoCasoBadge, ServiceChip } from '../common/Chips'
import { Flash } from '../common/Flash'
import { Modal } from '../common/Modal'
import { CaseTimeline } from '../cliente/Cards'
import { ActionBar, AppointmentList, CaseFile, ContractTracker, QrScanDialog } from './Citas'

// ───────── Casos abiertos ─────────
function Semaforo({ s }: { s: 'verde' | 'ambar' | 'rojo' }) {
  const m = { verde: ['bg-verde', 'A tiempo'], ambar: ['bg-ambar', 'Vence mañana'], rojo: ['bg-rojo', 'Vencido'] }[s]
  return <span className="inline-flex items-center gap-1.5 text-xs"><span className={`h-3 w-3 rounded-full ${m[0]}`} />{m[1]}</span>
}

function OpenCasesTable() {
  const casos = useDemo((s) => s.casos)
  const det = useDemo((s) => s.casoDetalle)
  const flash = useDemo((s) => s.flash)
  const setUI = useDemo((s) => s.setUI)
  const avanzar = useDemo((s) => s.avanzarCaso)
  const abiertos = casos.filter((c) => c.estado !== 'cerrado')
  const sel = casos.find((c) => c.numero === det)
  return (
    <section className="card overflow-hidden relative" aria-label="Casos abiertos">
      <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center gap-2">
        <h2 className="font-bold text-marino mr-auto">Casos abiertos</h2><ServiceChip s="S5" />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead>
            <tr className="text-left text-xs text-txt2 bg-gray-50">
              {['N.º de caso', 'Cliente', 'Motivo', 'Responsable', 'Fecha comprometida', 'Estado', 'Semáforo'].map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {abiertos.map((c) => (
              <tr key={`${c.numero}-${flash[c.numero] ?? 0}`} data-caso={c.numero}
                className={`border-t border-[#F0F0F0] cursor-pointer hover:bg-gray-50 ${flash[c.numero] ? 'flash' : ''}`}
                onClick={() => setUI({ casoDetalle: c.numero })}>
                <td className="px-3 py-2 font-semibold whitespace-nowrap">{c.numero}</td>
                <td className="px-3 py-2 whitespace-nowrap">{c.clienteNombre}</td>
                <td className="px-3 py-2 text-txt2 max-w-[180px]">{c.motivo}</td>
                <td className="px-3 py-2 whitespace-nowrap">{c.responsable}</td>
                <td className="px-3 py-2 whitespace-nowrap">{c.fechaCompromiso}</td>
                <td className="px-3 py-2"><EstadoCasoBadge e={c.estado} /></td>
                <td className="px-3 py-2"><Semaforo s={c.semaforo} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <AnimatePresence>
        {sel && (
          <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            className="absolute top-0 right-0 bottom-0 w-[300px] max-w-full bg-white border-l border-[#E5E7EB] shadow-xl p-4 overflow-auto z-10" aria-label="Detalle del caso">
            <div className="flex items-start justify-between gap-2">
              <div><p className="font-bold text-marino text-sm">{sel.numero}</p><p className="text-xs text-txt2">{sel.clienteNombre}</p></div>
              <button aria-label="Cerrar detalle" className="h-11 w-11 grid place-items-center -mt-2 -mr-2" onClick={() => setUI({ casoDetalle: null })}><X size={18} /></button>
            </div>
            <p className="text-sm my-2">{sel.motivo}</p>
            <CaseTimeline caso={sel} asesor />
            {sel.estado === 'resuelto' && <p className="text-xs rounded-lg bg-amber-50 border border-ambar/40 px-2 py-1.5 mt-1 mb-2">Esperando confirmación del cliente</p>}
            <div className="flex flex-col gap-2 mt-2">
              <button className="btn-secondary" disabled={sel.estado !== 'registrado'} onClick={() => avanzar(sel.numero)}>Marcar en proceso</button>
              <button className="btn-secondary" disabled={sel.estado !== 'en_proceso'} onClick={() => avanzar(sel.numero)}>Marcar resuelto</button>
            </div>
            <p className="text-[11px] text-txt2 mt-3">El caso solo se cierra cuando el cliente confirma.</p>
          </motion.aside>
        )}
      </AnimatePresence>
    </section>
  )
}

// ───────── Registrar pendiente ─────────
function PendingCaseDialog() {
  const open = useDemo((s) => s.pendienteOpen)
  const setUI = useDemo((s) => s.setUI)
  const registrar = useDemo((s) => s.registrarCaso)
  const [motivo, setMotivo] = useState(MOTIVOS_CASO[0])
  const [resp, setResp] = useState(ASESOR.nombre)
  const [fecha, setFecha] = useState('2026-11-10')
  useEffect(() => { if (open) { setMotivo(MOTIVOS_CASO[0]); setResp(ASESOR.nombre); setFecha('2026-11-10') } }, [open])
  return (
    <Modal open={open} onClose={() => setUI({ pendienteOpen: false })} title="Registrar pendiente">
      <div className="space-y-3 text-sm">
        <label className="block"><span className="font-semibold">Motivo</span>
          <select value={motivo} onChange={(e) => setMotivo(e.target.value)} className="mt-1 w-full min-h-[44px] rounded-lg border border-[#D1D5DB] px-2 bg-white">
            {MOTIVOS_CASO.map((m) => <option key={m}>{m}</option>)}
          </select></label>
        <label className="block"><span className="font-semibold">Responsable</span>
          <input value={resp} onChange={(e) => setResp(e.target.value)} className="mt-1 w-full min-h-[44px] rounded-lg border border-[#D1D5DB] px-3" /></label>
        <label className="block"><span className="font-semibold">Fecha comprometida</span>
          <input type="date" min="2026-11-07" value={fecha} onChange={(e) => setFecha(e.target.value)} className="mt-1 w-full min-h-[44px] rounded-lg border border-[#D1D5DB] px-3" /></label>
        <div>
          <p className="font-semibold mb-1">Vista previa del mensaje a Carla</p>
          <div className="rounded-xl bg-[#EFE7DC] p-3">
            <div className="bg-white rounded-xl p-3 border-l-4 border-l-verde text-[13px] space-y-0.5">
              <p className="font-bold">Caso {NUMERO_CASO_CARLA}</p>
              <p>{motivo}</p>
              <p><span className="text-txt2">Responsable:</span> {resp || '—'}</p>
              <p><span className="text-txt2">Fecha comprometida:</span> {fecha ? fmtFecha(fecha) : '—'}</p>
              <p className="text-xs text-txt2 pt-1">Escribe tu número de caso cuando quieras saber cómo va.</p>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button className="btn-secondary" onClick={() => setUI({ pendienteOpen: false })}>Cancelar</button>
          <button className="btn-primary" disabled={!resp.trim() || !fecha}
            onClick={() => { registrar({ motivo, responsable: resp, fechaISO: fecha }); setUI({ asesorTab: 'casos' }) }}>Guardar y enviar</button>
        </div>
      </div>
    </Modal>
  )
}

// ───────── Vista completa ─────────
export function AdvisorView({ className = '', compactDefault = false }: { className?: string; compactDefault?: boolean }) {
  const tab = useDemo((s) => s.asesorTab)
  const setUI = useDemo((s) => s.setUI)
  const citas = useDemo((s) => s.citas)
  const casos = useDemo((s) => s.casos)
  const cita = useDemo((s) => s.cita)
  const [colapsado, setColapsado] = useState(compactDefault || (typeof window !== "undefined" && window.innerWidth < 1024))
  const nCitas = citas.length
  const nCasos = casos.filter((c) => c.estado !== 'cerrado').length
  const enAtencion = cita && (cita.estado === 'en_atencion' || cita.estado === 'atendida')
  const nav = [
    { k: 'citas' as const, t: 'Citas de hoy', n: nCitas, Ic: CalendarDays },
    { k: 'casos' as const, t: 'Casos abiertos', n: nCasos, Ic: FolderOpen },
  ]
  return (
    <div className={`flex bg-fondo rounded-2xl border border-[#E5E7EB] overflow-hidden ${className}`} data-advisor>
      <aside className={`hidden md:flex flex-col bg-white border-r border-[#E5E7EB] shrink-0 transition-all ${colapsado ? 'w-16' : 'w-60'}`} aria-label="Menú del asesor">
        <div className="p-3 flex items-center justify-between gap-1 border-b border-[#F0F0F0] min-h-[56px]">
          {!colapsado && <p className="text-xs font-bold text-marino leading-tight">Tienda Entel<br />Plaza Norte</p>}
          <button aria-label={colapsado ? 'Expandir menú' : 'Contraer menú'} onClick={() => setColapsado((c) => !c)} className="h-11 w-11 grid place-items-center rounded-lg hover:bg-gray-100 text-txt2 mx-auto">
            {colapsado ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>
        <nav className="p-2 space-y-1 flex-1">
          {nav.map(({ k, t, n, Ic }) => (
            <button key={k} onClick={() => setUI({ asesorTab: k })} aria-label={t} aria-current={tab === k}
              className={`w-full flex items-center gap-2.5 rounded-xl px-3 min-h-[44px] text-sm font-medium ${tab === k ? 'bg-naranja/10 text-[#C2500F]' : 'text-txt2 hover:bg-gray-100'} ${colapsado ? 'justify-center px-0' : ''}`}>
              <Ic size={18} />
              {!colapsado && <><span className="flex-1 text-left">{t}</span><span className="text-xs rounded-full bg-gray-100 px-2 py-0.5 font-semibold text-txt">{n}</span></>}
            </button>
          ))}
        </nav>
        <div className={`p-3 border-t border-[#F0F0F0] flex items-center gap-2 ${colapsado ? 'justify-center' : ''}`}>
          <div className="h-9 w-9 rounded-full bg-marino text-white grid place-items-center text-xs font-bold shrink-0">{ASESOR.iniciales}</div>
          {!colapsado && <div className="text-xs leading-tight"><p className="font-semibold">{ASESOR.nombre}</p><p className="text-txt2">{ASESOR.modulo}</p></div>}
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-[#E5E7EB] px-4 min-h-[56px] flex items-center gap-3 shrink-0 flex-wrap py-1.5">
          <p className="text-sm font-semibold text-marino mr-auto">{ASESOR.modulo} · {ASESOR.nombre} · Sáb 07 nov</p>
          <button className="btn-dark" onClick={() => setUI({ qrOpen: true })}><QrCode size={18} /> Escanear QR</button>
        </header>
        <div className="md:hidden flex bg-white border-b border-[#E5E7EB]">
          {nav.map(({ k, t, n }) => (
            <button key={k} onClick={() => setUI({ asesorTab: k })} className={`flex-1 min-h-[44px] text-sm font-medium border-b-2 ${tab === k ? 'border-naranja text-[#C2500F]' : 'border-transparent text-txt2'}`}>{t} ({n})</button>
          ))}
        </div>
        <main className="flex-1 overflow-y-auto p-4 space-y-4" data-advisor-scroll>
          {tab === 'citas' ? (
            <>
              {enAtencion && <><CaseFile /><ContractTracker /></>}
              <Flash k="citas-lista" className="rounded-card"><AppointmentList /></Flash>
            </>
          ) : <OpenCasesTable />}
        </main>
        <ActionBar />
      </div>
      <QrScanDialog />
      <PendingCaseDialog />
    </div>
  )
}
