import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Play, RotateCcw } from 'lucide-react'
import { useDemo } from '../store/demoStore'
import { PASOS, ejecutarPaso, irAPaso } from '../logic/demoScript'
import { ClienteView } from '../components/cliente/ClienteView'
import { AdvisorView } from '../components/asesor/AdvisorView'
import { ServiceChip } from '../components/common/Chips'
import { NUMERO_CASO_CARLA } from '../data/seed'

function Cierre() {
  const quizIdx = useDemo((s) => s.quizIdx)
  const casos = useDemo((s) => s.casos)
  const repetir = useDemo((s) => s.reiniciarDemo)
  const tieneCaso = casos.some((c) => c.numero === NUMERO_CASO_CARLA)
  const etapas = ['Antes de ir', 'Llegada', 'Atención y firma', 'Después']
  const cards = [
    ['1', 'sola visita'], ['0', 'veces repitió su caso'], [`${Math.min(quizIdx, 3)}/3`, 'preguntas del contrato correctas'],
    [tieneCaso ? '1' : '0', 'pendiente con número, responsable y fecha'],
  ]
  return (
    <div className="card p-6 sm:p-10 text-center max-w-4xl mx-auto">
      <h2 className="text-2xl sm:text-4xl font-extrabold text-marino leading-tight">De descubrir al cliente en el mostrador a conocerlo antes de que llegue</h2>
      <ol className="mt-8 flex flex-wrap justify-center gap-3">
        {etapas.map((e) => (
          <li key={e} className="flex items-center gap-2 rounded-full bg-green-50 border border-verde/40 px-4 min-h-[44px] font-semibold text-marino">
            <span className="h-6 w-6 rounded-full bg-verde text-white grid place-items-center"><Check size={14} /></span>{e}
          </li>
        ))}
      </ol>
      <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map(([v, t]) => (
          <div key={t} className="rounded-2xl bg-fondo border border-[#E5E7EB] p-4">
            <p className="text-3xl font-extrabold text-naranja">{v}</p><p className="text-sm text-txt2 mt-1">{t}</p>
          </div>
        ))}
      </div>
      <button className="btn-primary mt-8" onClick={repetir}><RotateCcw size={16} /> Volver a empezar</button>
    </div>
  )
}

export default function Demo() {
  const step = useDemo((s) => s.demoStep)
  const ejecutando = useDemo((s) => s.ejecutando)
  const rapido = useDemo((s) => s.rapido)
  const tieneCaso = useDemo((s) => s.casos.some((c) => c.numero === NUMERO_CASO_CARLA))
  const cita = useDemo((s) => s.cita)
  const contrato = useDemo((s) => s.contrato)
  const venta = useDemo((s) => s.ventaCerrada)
  const quizIdx = useDemo((s) => s.quizIdx)
  const docsLen = useDemo((s) => s.docs.length)
  const planId = useDemo((s) => s.planId)
  const diaSim = useDemo((s) => s.diaSimulado)
  const chatPaso = useDemo((s) => s.chatPaso)
  const reiniciar = useDemo((s) => s.reiniciarDemo)
  const paso = PASOS[step - 1]
  // vista activa (depende de estado en el paso 10)
  const vista = (void tieneCaso, paso.vista())
  const [tab, setTab] = useState<'cliente' | 'asesor'>('cliente')
  // El recorrido guiado siempre usa el flujo predefinido (Avance)
  useEffect(() => {
    useDemo.setState({ enDemo: true })
    return () => useDemo.setState({ enDemo: false })
  }, [])
  useEffect(() => { if (vista) setTab(vista) }, [vista, step])

  const ir = (n: number) => { void irAPaso(n) }
  const siguiente = () => step < 11 && ir(step + 1)
  const anterior = () => step > 1 && ir(step - 1)

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return
      if (e.key === 'ArrowRight') { e.preventDefault(); siguiente() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); anterior() }
      else if (e.key === 'Enter' && !['BUTTON', 'A'].includes(t.tagName) && step < 11 && !useDemo.getState().ejecutando) { e.preventDefault(); void ejecutarPaso(step) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  // pasos completados para el stepper (calculado con el estado actual)
  void [cita, contrato, venta, quizIdx, docsLen, planId, diaSim, chatPaso]
  const hecho = (n: number) => n < step || (n < 11 && PASOS[n - 1].hecho())

  const resaltado = (v: 'cliente' | 'asesor') => (vista === v ? 'ring-2 ring-naranja shadow-xl' : vista ? 'opacity-60' : '')

  return (
    <div className="max-w-[1320px] mx-auto px-3 sm:px-5 py-4">
      <div className="card p-3 sm:p-4 mb-4">
        <div className="flex items-center gap-3 flex-wrap">
          <ol className="flex items-center gap-1 overflow-x-auto hide-scroll flex-1 min-w-[220px]" aria-label="Pasos del recorrido">
            {PASOS.map((p) => {
              const act = p.n === step
              const ok = !act && hecho(p.n)
              return (
                <li key={p.n}>
                  <button onClick={() => ir(p.n)} disabled={ejecutando} aria-label={`Paso ${p.n}: ${p.titulo}`} aria-current={act ? 'step' : undefined}
                    className={`h-11 w-11 rounded-full grid place-items-center text-sm font-bold border-2 shrink-0 ${act ? 'bg-naranja border-naranja text-white' : ok ? 'bg-morado/10 border-morado text-morado' : 'bg-white border-[#D1D5DB] text-txt2'}`}>
                    {ok ? <Check size={16} /> : p.n}
                  </button>
                </li>
              )
            })}
          </ol>
          <div className="flex items-center gap-2">
            <button className="btn-secondary" onClick={anterior} disabled={step === 1 || ejecutando}><ArrowLeft size={16} /> <span className="hidden sm:inline">Anterior</span></button>
            {step < 11
              ? <button className="btn-primary" onClick={() => void ejecutarPaso(step)} disabled={ejecutando}><Play size={16} /> {ejecutando ? (rapido ? 'Preparando…' : 'Ejecutando…') : 'Ejecutar paso'}</button>
              : <button className="btn-primary" onClick={reiniciar}><RotateCcw size={16} /> Volver a empezar</button>}
            <button className="btn-secondary" onClick={siguiente} disabled={step === 11 || ejecutando}><span className="hidden sm:inline">Siguiente</span> <ArrowRight size={16} /></button>
          </div>
        </div>
        <div className="mt-3 border-t border-[#F0F0F0] pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-txt2">PASO {step} DE 11</span>
            {paso.chips.map((c) => <ServiceChip key={c} s={c} />)}
            {paso.problemas.map((p) => <span key={p} className="rounded-full bg-red-50 text-rojo border border-red-200 text-[11px] font-bold px-2 py-0.5">Problema {p}</span>)}
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-marino mt-1">{paso.titulo}</h1>
          <p className="text-sm sm:text-base text-txt2 mt-0.5 max-w-4xl">{paso.texto}</p>
        </div>
      </div>

      {step === 11 ? <Cierre /> : (
        <>
          <div className="lg:hidden flex mb-3 rounded-xl bg-white border border-[#E5E7EB] p-1" role="tablist">
            {(['cliente', 'asesor'] as const).map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
                className={`flex-1 min-h-[44px] rounded-lg text-sm font-semibold ${tab === t ? 'bg-marino text-white' : 'text-txt2'}`}>{t === 'cliente' ? 'Cliente' : 'Asesor'}</button>
            ))}
          </div>
          <div className="lg:grid lg:grid-cols-[410px_1fr] lg:gap-5 items-start">
            <div className={`${tab === 'cliente' ? 'block' : 'hidden'} lg:block rounded-[52px] transition-all ${resaltado('cliente')}`}>
              <p className="hidden lg:block text-center text-xs font-bold text-txt2 py-1">VISTA CLIENTE · Carla</p>
              <ClienteView />
            </div>
            <div className={`${tab === 'asesor' ? 'block' : 'hidden'} lg:block rounded-2xl transition-all ${resaltado('asesor')}`}>
              <p className="hidden lg:block text-center text-xs font-bold text-txt2 py-1">VISTA ASESOR · Luis</p>
              <AdvisorView className="h-[780px] max-lg:h-[760px]" compactDefault />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
