import { useState } from 'react'
import { KeyRound, Settings2, ShieldAlert } from 'lucide-react'
import { modoIA, useDemo } from '../../store/demoStore'
import { Modal } from '../common/Modal'
import { borrarClave, detectarFuente, guardarClave, leerClave, MODELO, probarClave } from '../../logic/llmClient'

export async function refrescarFuenteIA() {
  const f = await detectarFuente()
  useDemo.setState({ iaFuente: f })
}

/** Píldora "Modo IA / Modo Avance" + acceso a la configuración (va en la cabecera del chat). */
export function ModoChatPill() {
  const ia = useDemo(modoIA)
  const modo = useDemo((s) => s.modoChat)
  const fuente = useDemo((s) => s.iaFuente)
  const ejecutando = useDemo((s) => s.ejecutando || s.enDemo)
  const error = useDemo((s) => s.iaError)
  const setModo = useDemo((s) => s.setModoChat)
  const setUI = useDemo((s) => s.setUI)

  let etiqueta: string
  let titulo: string
  if (ejecutando) { etiqueta = 'Modo Avance · recorrido'; titulo = 'El recorrido /demo siempre usa el flujo predefinido.' }
  else if (ia) { etiqueta = `✦ Modo IA · ${fuente === 'local' ? 'local' : 'clave de sesión'}${error ? ' · respaldo' : ''}`; titulo = error ? `Último mensaje con respaldo: ${error}` : 'Clic para cambiar a Modo Avance' }
  else if (modo === 'ia') { etiqueta = 'Modo Avance · IA sin configurar'; titulo = 'Configura una clave de DeepSeek para usar el Modo IA' }
  else { etiqueta = 'Modo Avance'; titulo = 'Clic para cambiar a Modo IA' }

  const alternar = () => {
    if (ejecutando) return
    if (ia) setModo('avance')
    else if (modo === 'avance' && fuente) setModo('ia')
    else { setModo('ia'); setUI({ configIAOpen: true }) }
  }

  return (
    <div className="flex items-center gap-1">
      <button onClick={alternar} disabled={ejecutando} title={titulo} data-modo-chat
        className={`rounded-full px-2 py-0.5 font-semibold border ${ia ? (error ? 'bg-amber-400/20 border-amber-300/60' : 'bg-turquesa/25 border-turquesa/60') : 'bg-white/10 border-white/30'} disabled:opacity-70`}>
        {etiqueta}
      </button>
      <button onClick={() => setUI({ configIAOpen: true })} aria-label="Configurar IA" title="Configurar IA"
        className="h-5 w-5 grid place-items-center rounded-full hover:bg-white/15">
        <Settings2 size={12} />
      </button>
    </div>
  )
}

export function ConfigIAModal() {
  const open = useDemo((s) => s.configIAOpen)
  const fuente = useDemo((s) => s.iaFuente)
  const setUI = useDemo((s) => s.setUI)
  const [clave, setClave] = useState('')
  const [estado, setEstado] = useState<{ tipo: 'ok' | 'error' | 'probando'; texto: string } | null>(null)
  const guardada = !!leerClave()
  const cerrar = () => { setUI({ configIAOpen: false }); setClave(''); setEstado(null) }

  const probarYGuardar = async () => {
    const k = clave.trim()
    if (!k) return
    setEstado({ tipo: 'probando', texto: 'Probando la clave…' })
    const r = await probarClave(k)
    if (!r.ok) { setEstado({ tipo: 'error', texto: r.error }); return }
    if (!guardarClave(k)) { setEstado({ tipo: 'error', texto: 'El navegador no permite guardar datos en esta pestaña (modo privado o bloqueado).' }); return }
    setClave('')
    await refrescarFuenteIA()
    useDemo.getState().setModoChat('ia')
    setEstado({ tipo: 'ok', texto: 'Clave válida. El chat ya usa el Modo IA.' })
  }
  const borrar = async () => {
    borrarClave()
    await refrescarFuenteIA()
    setEstado({ tipo: 'ok', texto: 'Clave borrada de esta pestaña.' })
  }

  return (
    <Modal open={open} onClose={cerrar} title="Configurar IA">
      <div className="space-y-3 text-sm">
        <p className="text-txt2">
          El asistente usa <strong>DeepSeek</strong> (<code>{MODELO}</code>). Sin clave o si falla, el chat responde con el flujo predefinido (<em>Modo Avance</em>).
        </p>
        <p className="rounded-xl bg-fondo border border-[#E5E7EB] px-3 py-2">
          Fuente actual: <strong>{fuente === 'local' ? 'servidor local (.env)' : fuente === 'clave' ? 'clave de esta pestaña' : 'ninguna'}</strong>
        </p>
        {fuente === 'local' && (
          <p className="text-txt2">Estás en <code>npm run dev</code> con <code>DEEPSEEK_API_KEY</code> en tu <code>.env</code>: no necesitas pegar nada aquí.</p>
        )}
        <div className="rounded-xl border-l-4 border-ambar bg-amber-50 px-3 py-2 flex gap-2">
          <ShieldAlert size={18} className="text-[#B45309] shrink-0 mt-0.5" />
          <p><strong>La clave se guarda solo en esta pestaña; no la uses en equipos compartidos.</strong> Se envía directamente a api.deepseek.com y se borra al cerrar la pestaña.</p>
        </div>
        <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void probarYGuardar() }}>
          <label className="block font-semibold text-marino" htmlFor="clave-ia">Clave de API de DeepSeek</label>
          <div className="flex gap-2">
            <input id="clave-ia" type="password" autoComplete="off" spellCheck={false} value={clave}
              onChange={(e) => setClave(e.target.value)} placeholder={guardada ? 'Ya hay una clave guardada' : 'sk-…'}
              className="flex-1 min-w-0 h-11 rounded-xl border border-[#D1D5DB] px-3 bg-white" />
            <button type="submit" className="btn-primary" disabled={!clave.trim() || estado?.tipo === 'probando'}>
              <KeyRound size={16} /> Probar y guardar
            </button>
          </div>
        </form>
        {estado && (
          <p role="status" className={estado.tipo === 'error' ? 'text-rojo' : estado.tipo === 'ok' ? 'text-verde font-semibold' : 'text-txt2'}>{estado.texto}</p>
        )}
        <div className="flex justify-between gap-2 pt-1">
          <button className="btn-secondary" onClick={() => void borrar()} disabled={!guardada}>Borrar clave</button>
          <button className="btn-secondary" onClick={cerrar}>Cerrar</button>
        </div>
      </div>
    </Modal>
  )
}
