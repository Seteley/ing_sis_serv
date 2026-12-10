// Cliente del LLM (DeepSeek, formato compatible con OpenAI).
// Orden de prioridad:
//   1. `npm run dev`: POST /api/chat → middleware de vite.config.ts, que lee DEEPSEEK_API_KEY de .env.
//   2. GitHub Pages: clave pegada en "Configurar IA", guardada solo en sessionStorage; el navegador
//      llama directo a api.deepseek.com (su API responde con cabeceras CORS para cualquier origen).
//   3. Sin clave o con error: quien llama usa la lógica Avance como respaldo.
// La clave NUNCA va en el código, en variables VITE_* ni en el build.

/** Modelo vigente según api-docs.deepseek.com (dic 2026). `deepseek-v4-flash` es un alias retirado. */
export const MODELO = 'deepseek-flash'
export const TIMEOUT_MS = 15_000
const URL_DEEPSEEK = 'https://api.deepseek.com/chat/completions'
const CLAVE_SESION = 'deepseek_api_key'

export type ToolCall = { id: string; type: 'function'; function: { name: string; arguments: string } }
export type MsgLLM =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string | null; tool_calls?: ToolCall[] }
  | { role: 'tool'; tool_call_id: string; content: string }
export type ToolDef = {
  type: 'function'
  function: { name: string; description: string; parameters: Record<string, unknown> }
}
export type Fuente = 'local' | 'clave'

export type TipoError = 'sin_ia' | 'timeout' | 'auth' | 'red' | 'api'
export class ErrorIA extends Error {
  constructor(message: string, public tipo: TipoError) { super(message) }
}

// ───────── clave de sesión (solo esta pestaña) ─────────
export function leerClave(): string | null {
  try { return sessionStorage.getItem(CLAVE_SESION) } catch { return null }
}
export function guardarClave(k: string): boolean {
  try { sessionStorage.setItem(CLAVE_SESION, k.trim()); return true } catch { return false }
}
export function borrarClave() {
  try { sessionStorage.removeItem(CLAVE_SESION) } catch { /* sin almacenamiento: nada que borrar */ }
}

// ───────── detección de la fuente ─────────
let proxyConClave: boolean | null = null
/** ¿Hay forma de llamar al LLM? 'local' (proxy de desarrollo con .env), 'clave' (sesión) o null. */
export async function detectarFuente(): Promise<Fuente | null> {
  if (import.meta.env.DEV && proxyConClave === null) {
    try {
      const r = await fetch('/api/chat/estado')
      proxyConClave = r.ok && (await r.json()).clave === true
    } catch { proxyConClave = false }
  }
  if (import.meta.env.DEV && proxyConClave) return 'local'
  return leerClave() ? 'clave' : null
}

// ───────── llamada ─────────
type Cuerpo = {
  messages: MsgLLM[]
  tools?: ToolDef[]
  tool_choice?: 'auto' | 'none'
  max_tokens?: number
  response_format?: { type: 'json_object' | 'text' }
}

async function llamar(cuerpo: Cuerpo, fuente: Fuente, clave?: string): Promise<Extract<MsgLLM, { role: 'assistant' }>> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  const payload = {
    model: MODELO,
    thinking: { type: 'disabled' }, // respuestas rápidas: sin razonamiento previo
    temperature: 0.3,
    max_tokens: 700,
    stream: false,
    ...cuerpo,
  }
  try {
    let res: Response
    if (fuente === 'local') {
      res = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload), signal: ctrl.signal,
      })
    } else {
      const k = clave ?? leerClave()
      if (!k) throw new ErrorIA('No hay clave configurada.', 'sin_ia')
      res = await fetch(URL_DEEPSEEK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${k}` },
        body: JSON.stringify(payload), signal: ctrl.signal,
      })
    }
    if (res.status === 401 || res.status === 403) throw new ErrorIA('La clave de DeepSeek no es válida.', 'auth')
    if (res.status === 402) throw new ErrorIA('La cuenta de DeepSeek no tiene saldo.', 'auth')
    if (res.status === 503 && fuente === 'local') throw new ErrorIA('Falta DEEPSEEK_API_KEY en .env.', 'sin_ia')
    if (!res.ok) throw new ErrorIA(`DeepSeek respondió ${res.status}.`, 'api')
    const j = await res.json()
    const m = j?.choices?.[0]?.message
    if (!m || typeof m !== 'object') throw new ErrorIA('Respuesta vacía del modelo.', 'api')
    return { role: 'assistant', content: typeof m.content === 'string' ? m.content : null, tool_calls: Array.isArray(m.tool_calls) ? m.tool_calls : undefined }
  } catch (e) {
    if (e instanceof ErrorIA) throw e
    if ((e as Error)?.name === 'AbortError') throw new ErrorIA('La IA tardó demasiado en responder.', 'timeout')
    throw new ErrorIA('Sin conexión con la IA.', 'red')
  } finally {
    clearTimeout(timer)
  }
}

export function chatCompletion(cuerpo: Cuerpo, fuente: Fuente) {
  return llamar(cuerpo, fuente)
}

/** Llamada mínima para validar una clave antes de guardarla. */
export async function probarClave(k: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await llamar({ messages: [{ role: 'user', content: 'Responde solo: ok' }], max_tokens: 5 }, 'clave', k.trim())
    return { ok: true }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}
