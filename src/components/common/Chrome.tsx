import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { RotateCcw, Wand2, CheckCircle2 } from 'lucide-react'
import { useDemo } from '../../store/demoStore'
import { Modal } from './Modal'

export function Banner() {
  return (
    <div className="fixed top-0 inset-x-0 z-[60] h-8 bg-marino text-white text-[11px] sm:text-xs flex items-center justify-center px-2 text-center">
      Prototipo académico — no oficial · UNI FIIS 2026-II · Datos ficticios
    </div>
  )
}

export function NavBar() {
  const [open, setOpen] = useState(false)
  const reiniciar = useDemo((s) => s.reiniciarDemo)
  const links = [['/', 'Inicio'], ['/demo', 'Recorrido guiado'], ['/cliente', 'Cliente'], ['/asesor', 'Asesor']]
  return (
    <header className="fixed top-8 inset-x-0 z-50 h-14 bg-white border-b border-[#E5E7EB] flex items-center gap-3 px-3 sm:px-6">
      <span className="font-bold text-marino text-sm sm:text-base whitespace-nowrap">Tienda Entel · Plaza Norte</span>
      <nav className="flex items-center gap-0.5 sm:gap-1 ml-1 sm:ml-4 overflow-x-auto hide-scroll" aria-label="Principal">
        {links.map(([to, t]) => (
          <NavLink
            key={to} to={to} end={to === '/'}
            className={({ isActive }) =>
              `px-2.5 sm:px-3 min-h-[44px] inline-flex items-center rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap ${
                isActive ? 'bg-naranja/10 text-[#C2500F]' : 'text-txt2 hover:bg-gray-100'}`}
          >{t}</NavLink>
        ))}
      </nav>
      <button onClick={() => setOpen(true)} className="btn-secondary ml-auto !px-3" aria-label="Reiniciar demo">
        <RotateCcw size={18} /> <span className="hidden md:inline">Reiniciar demo</span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="¿Reiniciar la demo?">
        <p className="text-sm text-txt2 mb-4">Se borrarán la cita, el contrato, el caso y el chat. Todo volverá al estado inicial.</p>
        <div className="flex justify-end gap-2">
          <button className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
          <button className="btn-primary" onClick={() => { reiniciar(); setOpen(false) }}>Sí, reiniciar</button>
        </div>
      </Modal>
    </header>
  )
}

export function Toaster() {
  const toasts = useDemo((s) => s.toasts)
  return (
    <div className="fixed top-24 right-3 z-[80] flex flex-col gap-2 pointer-events-none" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }}
            className="pointer-events-auto flex items-center gap-2 bg-marino text-white text-sm rounded-xl px-4 py-3 shadow-xl max-w-xs"
          >
            <CheckCircle2 size={18} className="text-turquesa shrink-0" /> {t.texto}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

export function DemoControls() {
  const [open, setOpen] = useState(false)
  const s = useDemo()
  const casoC = s.casos.find((c) => c.numero === 'CASO-PN-2026-0147')
  const items = [
    { t: 'Simular día de la cita', on: !!s.cita && s.cita.estado === 'reservada' && !s.diaSimulado, f: s.simularDiaCita },
    { t: 'Avanzar cola', on: s.cita?.estado === 'en_tienda' && (s.cita?.turnosAntes ?? 0) > 0, f: s.avanzarCola },
    { t: 'Avanzar caso', on: !!casoC && (casoC.estado === 'registrado' || casoC.estado === 'en_proceso'), f: () => s.avanzarCaso() },
  ]
  return (
    <div className="fixed bottom-20 md:bottom-4 right-3 md:right-4 z-[65]">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
            className="absolute bottom-14 right-0 w-60 bg-white border-2 border-dashed border-gray-400 rounded-2xl p-3 shadow-xl"
          >
            <p className="text-[11px] font-bold uppercase tracking-wide text-txt2 mb-2">Controles del presentador</p>
            <div className="flex flex-col gap-2">
              {items.map((i) => (
                <button key={i.t} disabled={!i.on} onClick={i.f} className="btn-secondary !justify-start w-full">{i.t}</button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        onClick={() => setOpen((o) => !o)} aria-label="Controles del presentador" aria-expanded={open}
        className="h-12 w-12 rounded-full bg-marino text-white grid place-items-center shadow-lg border-2 border-dashed border-white/60 hover:bg-[#142038]"
      ><Wand2 size={20} /></button>
    </div>
  )
}
