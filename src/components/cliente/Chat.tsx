import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, CheckCheck, FileText, MoreVertical, Send, Bell } from 'lucide-react'
import { modoIA, useDemo } from '../../store/demoStore'
import { AiBadge, Rich } from '../common/Chips'
import {
  AppointmentTicket, CaseCard, CaseTimeline, Checklist, DevicePicker, PlanCards, SlotPicker,
} from './Cards'
import type { Mensaje } from '../../types'
import { ModoChatPill } from './ConfigIA'

export function ChatHeader() {
  const escribiendo = useDemo((s) => s.pendientes > 0)
  const setUI = useDemo((s) => s.setUI)
  return (
    <div className="bg-marino text-white shrink-0">
      <div className="flex items-center gap-2 px-2 h-14">
        <span className="h-11 w-8 grid place-items-center" aria-hidden><ArrowLeft size={20} /></span>
        <div className="h-10 w-10 rounded-full bg-naranja grid place-items-center font-bold text-sm">TE</div>
        <div className="flex-1 min-w-0 leading-tight">
          <p className="font-semibold text-[15px] truncate">Tienda Entel Plaza Norte</p>
          <p className="text-xs text-white/75">{escribiendo ? 'escribiendo…' : 'en línea'}</p>
        </div>
        <button aria-label="Mis documentos" onClick={() => setUI({ docsOpen: true })} className="h-11 w-11 grid place-items-center rounded-full hover:bg-white/10">
          <MoreVertical size={20} />
        </button>
      </div>
      <div className="text-[10px] bg-black/20 py-0.5 px-2 text-white/80 flex items-center justify-between gap-2">
        <span className="truncate">Simulación de chat de WhatsApp</span>
        <ModoChatPill />
      </div>
    </div>
  )
}

function Bubble({ m, children, wide = false }: { m: Mensaje; children: React.ReactNode; wide?: boolean }) {
  const mio = m.autor === 'cliente'
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}
      className={`flex ${mio ? 'justify-end' : 'justify-start'}`}
    >
      <div className={`${wide ? 'w-[88%]' : 'max-w-[85%]'} rounded-2xl px-3 py-2 shadow-sm text-[14px] leading-snug ${mio ? 'bg-[#DCF8C6] rounded-tr-sm' : 'bg-white rounded-tl-sm'}`}>
        {children}
        <div className={`flex items-center justify-end gap-1 mt-0.5 text-[10px] text-gray-500`}>
          {m.esIA && <AiBadge title={m.contenido?.llm ? 'Respuesta generada por IA (DeepSeek)' : undefined} />}
          {m.hora}
          {mio && <CheckCheck size={14} className="text-sky-500" />}
        </div>
      </div>
    </motion.div>
  )
}

function Botones({ labels, activo }: { labels: string[]; activo: boolean }) {
  const enviar = useDemo((s) => s.enviarTextoCliente)
  return (
    <div className="mt-2 flex flex-col gap-1.5">
      {labels.map((b) => (
        <button key={b} disabled={!activo} onClick={() => enviar(b)}
          className="rounded-xl border border-naranja/60 text-[#C2500F] bg-orange-50 font-semibold min-h-[44px] px-3 text-sm hover:bg-orange-100 disabled:opacity-50 disabled:cursor-not-allowed">
          {b}
        </button>
      ))}
    </div>
  )
}

function Mensajito({ m }: { m: Mensaje }) {
  const paso = useDemo((s) => s.chatPaso)
  // Modo IA: los botones siguen activos aunque no sean del "paso actual" (la IA interpreta la respuesta)
  const ia = useDemo(modoIA)
  const libre = useDemo((s) => s.pendientes === 0)
  const casos = useDemo((s) => s.casos)
  const abrir = useDemo((s) => s.abrirContrato)
  const c = m.contenido
  switch (m.tipo) {
    case 'texto':
      return <Bubble m={m}><span className="whitespace-pre-line"><Rich text={c.texto} /></span></Bubble>
    case 'botones':
      return <Bubble m={m}><span className="whitespace-pre-line"><Rich text={c.texto} /></span><Botones labels={c.botones} activo={ia ? libre : paso === c.paso} /></Bubble>
    case 'planes':
      return <><Bubble m={m}><Rich text={c.texto} /></Bubble><div className="pl-1"><PlanCards /></div></>
    case 'checklist':
      return <Bubble m={m} wide><p className="mb-2"><Rich text={c.texto} /></p><Checklist /></Bubble>
    case 'equipos':
      return <Bubble m={m} wide><p className="mb-2"><Rich text={c.texto} /></p><DevicePicker /></Bubble>
    case 'franjas':
      return <Bubble m={m} wide><p className="mb-2"><Rich text={c.texto} /></p><SlotPicker /></Bubble>
    case 'ticket':
      return <Bubble m={m} wide><AppointmentTicket /></Bubble>
    case 'aviso': {
      const tono = c.tono === 'ambar' ? 'bg-amber-50 border-ambar' : c.tono === 'naranja' ? 'bg-orange-100 border-naranja' : 'bg-teal-50 border-turquesa'
      return (
        <Bubble m={m} wide>
          <div className={`rounded-xl border-l-4 px-3 py-2 ${tono}`}>
            {c.titulo && <p className="font-bold text-marino flex items-center gap-1.5">{c.tono === 'turquesa' && <Bell size={14} />}{c.titulo}</p>}
            <p><Rich text={c.texto} /></p>
          </div>
        </Bubble>
      )
    }
    case 'contrato':
      return (
        <Bubble m={m} wide>
          <div className="flex gap-3 items-start">
            <div className="h-11 w-11 rounded-xl bg-orange-100 text-naranja grid place-items-center shrink-0"><FileText size={22} /></div>
            <div>
              <p className="font-bold text-marino">Contrato Claro · Resumen de tu plan</p>
              <p className="text-xs text-txt2">Léelo antes de firmar (2 min)</p>
            </div>
          </div>
          <button className="btn-primary w-full mt-2" onClick={abrir}>Abrir</button>
        </Bubble>
      )
    case 'caso': {
      const caso = casos.find((x) => x.numero === c.numero)
      return caso ? <Bubble m={m} wide><CaseCard caso={caso} /></Bubble> : null
    }
    case 'estado_caso': {
      const caso = casos.find((x) => x.numero === c.numero)
      return caso ? (
        <Bubble m={m} wide>
          <p className="font-bold text-marino mb-2">Estado de tu caso · {caso.numero}</p>
          <CaseTimeline caso={caso} />
        </Bubble>
      ) : null
    }
    case 'confirmar_caso': {
      const caso = casos.find((x) => x.numero === c.numero)
      return (
        <Bubble m={m}>
          <Rich text={c.texto} />
          <Botones labels={c.botones} activo={caso?.estado === 'resuelto'} />
        </Bubble>
      )
    }
    default:
      return null
  }
}

export function ChatThread() {
  const mensajes = useDemo((s) => s.mensajes)
  const pend = useDemo((s) => s.pendientes)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [mensajes.length, pend])
  // La altura cambia al marcar casillas/elegir; reajusta con un pequeño retraso
  useEffect(() => {
    const t = setTimeout(() => ref.current?.scrollTo({ top: ref.current.scrollHeight }), 350)
    return () => clearTimeout(t)
  }, [mensajes.length])
  return (
    <div ref={ref} className="chat-bg flex-1 overflow-y-auto px-3 py-3 space-y-2" aria-live="polite" aria-label="Conversación" data-chat>
      {mensajes.map((m, i) => (
        <div key={m.id} className="space-y-2">
          {(i === 0 || mensajes[i - 1].dia !== m.dia) && (
            <div className="flex justify-center"><span className="bg-white/80 text-[11px] text-gray-600 rounded-lg px-2.5 py-0.5 shadow-sm">{m.dia}</span></div>
          )}
          <Mensajito m={m} />
        </div>
      ))}
      {pend > 0 && (
        <div className="flex justify-start" aria-label="escribiendo">
          <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 flex gap-1.5 shadow-sm"><span className="dot" /><span className="dot" /><span className="dot" /></div>
        </div>
      )}
    </div>
  )
}

export function QuickReplies() {
  const paso = useDemo((s) => s.chatPaso)
  const casos = useDemo((s) => s.casos)
  const pend = useDemo((s) => s.pendientes)
  const enviar = useDemo((s) => s.enviarTextoCliente)
  const caso = casos.find((c) => c.numero === 'CASO-PN-2026-0147')
  let chips: string[] = []
  if (paso === 'c0') chips = ['Quiero cambiarme a Entel con mi número', 'Quiero una línea postpago nueva', 'Otro trámite']
  else if (caso && caso.estado !== 'cerrado') chips = ['Consultar mi caso']
  if (!chips.length) return null
  return (
    <div className="flex gap-2 overflow-x-auto hide-scroll px-3 py-2 bg-[#F0F0F0] shrink-0" data-quick>
      {chips.map((c) => (
        <button key={c} disabled={pend > 0} onClick={() => enviar(c)}
          className="shrink-0 rounded-full bg-white border border-[#D1D5DB] text-[13px] px-3 min-h-[40px] text-marino font-medium hover:bg-gray-50 disabled:opacity-50">
          {c}
        </button>
      ))}
    </div>
  )
}

export function Composer() {
  const v = useDemo((s) => s.composerText)
  const set = useDemo((s) => s.setComposerText)
  const enviar = useDemo((s) => s.enviarTextoCliente)
  const pend = useDemo((s) => s.pendientes)
  return (
    <form className="flex items-center gap-2 px-2 py-2 bg-[#F0F0F0] shrink-0"
      onSubmit={(e) => { e.preventDefault(); enviar(v) }}>
      <input
        value={v} onChange={(e) => set(e.target.value)} placeholder="Escribe un mensaje" aria-label="Escribe un mensaje" maxLength={1000}
        className="flex-1 h-11 rounded-full px-4 text-[14px] border border-transparent bg-white focus:border-naranja outline-none"
      />
      <button type="submit" aria-label="Enviar" disabled={!v.trim() || pend > 0}
        className="h-11 w-11 rounded-full bg-naranja text-white grid place-items-center disabled:opacity-50">
        <Send size={18} />
      </button>
    </form>
  )
}

export function PushNotification() {
  const push = useDemo((s) => s.push)
  return (
    <AnimatePresence>
      {push && (
        <motion.div
          key={push.id} role="alert"
          initial={{ y: -90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -90, opacity: 0 }}
          className="absolute top-8 inset-x-3 z-30 bg-white/95 backdrop-blur rounded-2xl shadow-xl border border-gray-200 p-3 flex gap-3"
        >
          <div className="h-9 w-9 rounded-xl bg-naranja text-white grid place-items-center font-bold text-xs shrink-0">TE</div>
          <div className="text-[13px] leading-snug">
            <p className="font-bold text-marino">Tienda Entel</p>
            <p>{push.texto}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
