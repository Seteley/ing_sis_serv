import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, ChevronRight, FileText, CalendarCheck, FolderOpen, Check, CheckCircle2 } from 'lucide-react'
import { useDemo } from '../../store/demoStore'
import { EQUIPOS, PLANES, QUIZ } from '../../data/seed'
import { soles, shuffle } from '../../logic/format'
import { AiBadge } from '../common/Chips'
import { AppointmentTicket, CaseCard } from './Cards'

const CHIPS_DUDA = ['¿Y si me voy a los 6 meses?', '¿Me pueden subir el precio?', '¿Qué es roaming?']

function Quiz() {
  const idx = useDemo((s) => s.quizIdx)
  const intento = useDemo((s) => s.quizIntento)
  const fb = useDemo((s) => s.quizFeedback)
  const responder = useDemo((s) => s.responderQuiz)
  const confirmar = useDemo((s) => s.confirmarContrato)
  const planId = useDemo((s) => s.planId)
  const pen = PLANES.find((p) => p.id === planId)?.penalidadEquipo ?? 480
  if (idx >= 3) {
    return (
      <div className="text-center py-6 space-y-4">
        <div className="mx-auto h-16 w-16 rounded-full bg-green-100 text-verde grid place-items-center"><Check size={36} /></div>
        <p className="text-2xl font-extrabold text-marino">Respondiste 3 de 3 ✅</p>
        <p className="text-base text-txt2">Ya conoces tu permanencia, tu penalidad y qué puede subir tu recibo.</p>
        <button className="btn-primary w-full !text-base !min-h-[52px]" onClick={confirmar}>Confirmo que entendí las condiciones</button>
      </div>
    )
  }
  const q = QUIZ[idx]
  const orden = intento > 0 ? shuffle([0, 1, 2], idx * 13 + intento) : [0, 1, 2]
  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold text-txt2">Pregunta {idx + 1} de 3</p>
        <div className="h-2 rounded-full bg-gray-200 mt-1 overflow-hidden"><div className="h-full bg-naranja transition-all" style={{ width: `${((idx + (fb?.ok ? 1 : 0)) / 3) * 100}%` }} /></div>
      </div>
      <p className="text-xl font-bold text-marino">{q.pregunta}</p>
      <div className="space-y-2">
        {orden.map((oi) => {
          const sel = fb?.opcion === oi
          const cls = sel ? (fb!.ok ? 'bg-green-100 border-verde text-green-900' : 'bg-red-100 border-rojo text-red-900') : 'bg-white border-[#D1D5DB]'
          return (
            <button key={oi} data-opcion={oi} disabled={!!fb} onClick={() => responder(idx, oi)}
              className={`w-full text-left rounded-xl border-2 px-4 min-h-[56px] text-base font-medium flex items-center justify-between gap-2 ${cls}`}>
              {q.opciones[oi].replace('{pen}', String(pen))}
              {sel && fb!.ok && <Check className="text-verde shrink-0" />}
            </button>
          )
        })}
      </div>
      {fb?.ok && <p className="text-lg font-bold text-verde">¡Bien!</p>}
      {fb && !fb.ok && <p className="text-base font-semibold text-rojo">{fb.texto}</p>}
    </div>
  )
}

function DudaBox() {
  const texto = useDemo((s) => s.dudaTexto)
  const setUI = useDemo((s) => s.setUI)
  const preguntar = useDemo((s) => s.preguntarContrato)
  const pensando = useDemo((s) => s.dudaPensando)
  const resp = useDemo((s) => s.contrato.respuestas)
  const ultima = resp[resp.length - 1]
  return (
    <div className="rounded-2xl border-2 border-turquesa/40 bg-teal-50/60 p-4 space-y-3">
      <p className="font-bold text-marino text-base">¿Tienes una duda? Pregúntame</p>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); preguntar(texto); setUI({ dudaTexto: '' }) }}>
        <input value={texto} onChange={(e) => setUI({ dudaTexto: e.target.value })} aria-label="Tu duda"
          placeholder="Escribe tu duda" className="flex-1 min-w-0 h-12 rounded-xl border border-[#D1D5DB] px-3 text-base bg-white" />
        <button className="btn-dark !px-4" type="submit" disabled={!texto.trim() || pensando}>Enviar</button>
      </form>
      <div className="flex flex-wrap gap-2">
        {CHIPS_DUDA.map((c) => (
          <button key={c} disabled={pensando} onClick={() => preguntar(c)}
            className="rounded-full bg-white border border-[#D1D5DB] px-3 min-h-[40px] text-sm text-marino">{c}</button>
        ))}
      </div>
      {pensando && <div className="flex gap-1.5 py-1" aria-label="escribiendo"><span className="dot" /><span className="dot" /><span className="dot" /></div>}
      {!pensando && ultima && (
        <div className="bg-white rounded-xl p-3 border border-turquesa/30" data-respuesta aria-live="polite">
          <p className="text-sm text-txt2 mb-1">{ultima.pregunta}</p>
          <p className="text-base"><AiBadge className="mr-1 align-middle" /> {ultima.texto}</p>
        </div>
      )}
    </div>
  )
}

export function ContractSheet() {
  const open = useDemo((s) => s.contractOpen)
  const quizModo = useDemo((s) => s.quizModo)
  const planId = useDemo((s) => s.planId)
  const equipoId = useDemo((s) => s.equipoId)
  const contrato = useDemo((s) => s.contrato)
  const setUI = useDemo((s) => s.setUI)
  const iniciar = useDemo((s) => s.iniciarQuiz)
  const diaChat = useDemo((s) => s.diaChat)
  const plan = PLANES.find((p) => p.id === planId) ?? PLANES[0]
  const eq = EQUIPOS.find((e) => e.id === equipoId)
  const lectura = contrato.estado === 'confirmado'
  const bloques = [
    ['📅', 'Permanencia', `Te comprometes a quedarte ${plan.permanenciaMeses} meses.`],
    ['💸', 'Penalidad del equipo', eq
      ? `Si te vas antes de los ${plan.permanenciaMeses} meses, pagas lo que falte del equipo: hasta ${soles(plan.penalidadEquipo)}.`
      : `Si te vas antes de los ${plan.permanenciaMeses} meses, pagas lo que falte del equipo (hasta ${soles(plan.penalidadEquipo)}, si llevas uno).`],
    ['➕', 'Cargos adicionales', 'Tu recibo puede subir si usas roaming o servicios de terceros.'],
    ['📶', 'Qué incluye', `${plan.datos}. ${plan.beneficios.join(', ')}.`],
    ['🗓️', 'Desde cuándo', 'Desde que se active tu línea.'],
  ]
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="absolute inset-0 z-40 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setUI({ contractOpen: false })} />
          <motion.div
            role="dialog" aria-label="Contrato Claro" data-contract-sheet
            className="absolute inset-x-0 bottom-0 z-50 h-[90%] bg-white rounded-t-3xl flex flex-col"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.3 }}
          >
            <div className="flex items-center justify-between px-5 pt-4 pb-2 shrink-0">
              <span className="text-sm font-bold text-[#C2500F]">S4 · Contrato Claro</span>
              <button aria-label="Cerrar" className="h-11 w-11 grid place-items-center rounded-full hover:bg-gray-100" onClick={() => setUI({ contractOpen: false })}><X size={22} /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 pb-6 text-base" data-sheet-scroll>
              {quizModo && !lectura ? <Quiz /> : (
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-txt2">Esto es lo que vas a contratar</p>
                    <p className="text-xl font-extrabold text-marino">{plan.nombre}</p>
                    <p><span className="text-4xl font-extrabold text-naranja">S/ {plan.precioMensual.toFixed(2)}</span> <span className="text-base text-txt2">/mes</span></p>
                    {eq && <p className="text-base text-txt2">Con {eq.nombre} {eq.detalle}</p>}
                  </div>
                  <div className="space-y-2.5">
                    {bloques.map(([ic, t, d]) => (
                      <div key={t} className="flex gap-3 rounded-xl bg-gray-50 border border-[#E5E7EB] p-3">
                        <span className="text-2xl leading-none">{ic}</span>
                        <div><p className="font-bold text-marino">{t}</p><p className="text-base">{d}</p></div>
                      </div>
                    ))}
                  </div>
                  {lectura ? (
                    <p className="flex items-center gap-2 text-verde font-bold"><CheckCircle2 /> Confirmado el {diaChat === 'Hoy' ? 'Sáb 07 nov' : diaChat} · {contrato.horas.confirmado}</p>
                  ) : (
                    <>
                      <DudaBox />
                      <button className="btn-primary w-full !text-base !min-h-[52px]" onClick={iniciar}>Responder 3 preguntas</button>
                    </>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

export function DocumentsSheet() {
  const open = useDemo((s) => s.docsOpen)
  const cita = useDemo((s) => s.cita)
  const contrato = useDemo((s) => s.contrato)
  const casos = useDemo((s) => s.casos)
  const setUI = useDemo((s) => s.setUI)
  const [det, setDet] = useState<'cita' | 'caso' | null>(null)
  const caso = casos.find((c) => c.numero === 'CASO-PN-2026-0147')
  const cerrar = () => { setUI({ docsOpen: false }); setDet(null) }
  const items: { k: string; t: string; sub: string; ic: JSX.Element; f: () => void }[] = []
  if (cita) items.push({ k: 'cita', t: 'Tu cita', sub: `${cita.dia} · ${cita.franja}`, ic: <CalendarCheck />, f: () => setDet('cita') })
  if (contrato.estado !== 'no_enviado') items.push({
    k: 'contrato', t: 'Contrato Claro', sub: contrato.estado === 'confirmado' ? `Confirmado · ${contrato.horas.confirmado}` : 'Pendiente de confirmar',
    ic: <FileText />, f: () => { cerrar(); setUI({ contractOpen: true }) },
  })
  if (caso) items.push({ k: 'caso', t: `Caso ${caso.numero}`, sub: caso.motivo, ic: <FolderOpen />, f: () => setDet('caso') })
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="absolute inset-0 z-40 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={cerrar} />
          <motion.div role="dialog" aria-label="Mis documentos"
            className="absolute inset-x-0 bottom-0 z-50 h-[75%] bg-white rounded-t-3xl flex flex-col"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.3 }}>
            <div className="flex items-center justify-between px-5 pt-4 pb-2 shrink-0">
              <p className="text-lg font-bold text-marino">{det ? (det === 'cita' ? 'Tu cita' : 'Tu caso') : 'Mis documentos'}</p>
              <div className="flex gap-1">
                {det && <button className="btn-secondary !min-h-[40px]" onClick={() => setDet(null)}>Volver</button>}
                <button aria-label="Cerrar" className="h-11 w-11 grid place-items-center rounded-full hover:bg-gray-100" onClick={cerrar}><X size={22} /></button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-5 pb-6">
              {det === 'cita' ? <AppointmentTicket /> : det === 'caso' && caso ? <CaseCard caso={caso} /> : items.length === 0 ? (
                <p className="text-center text-txt2 py-10">Aquí aparecerán tu cita, tu resumen de contrato y tus casos.</p>
              ) : (
                <ul className="space-y-2">
                  {items.map((i) => (
                    <li key={i.k}>
                      <button onClick={i.f} className="w-full flex items-center gap-3 rounded-xl border border-[#E5E7EB] p-3 min-h-[56px] text-left hover:bg-gray-50">
                        <span className="h-10 w-10 rounded-xl bg-orange-100 text-naranja grid place-items-center shrink-0">{i.ic}</span>
                        <span className="flex-1 min-w-0"><span className="block font-semibold text-marino text-sm">{i.t}</span><span className="block text-xs text-txt2 truncate">{i.sub}</span></span>
                        <ChevronRight size={18} className="text-gray-400" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
