// Tools que el LLM puede pedir. Se ejecutan en el navegador sobre el store.
// Regla: el modelo conversa, las tools validan. Nada de lo que envía el modelo se usa sin revisar.
import { datosReserva, useDemo, type ResAccion } from '../store/demoStore'
import type { MensajeNuevo, Operador, Tramite } from '../types'
import { DIAS, EQUIPOS, NUMERO_CASO_CARLA, PLANES } from '../data/seed'
import { faltantes, normalizarDia, resumenFranjas, sanear } from './reserva'
import { detectarOperador } from './intent'
import type { ToolDef } from './llmClient'

const fn = (name: string, description: string, properties: Record<string, unknown> = {}, required: string[] = []): ToolDef => ({
  type: 'function',
  function: { name, description, parameters: { type: 'object', properties, required, additionalProperties: false } },
})
const confirmado = { type: 'boolean', description: 'true solo si el cliente confirmó explícitamente en su último mensaje' }
const dia = { type: 'string', description: `Día de la cita: ${DIAS.join(', ')} (también acepta "sábado", "mañana"...)` }
const franja = { type: 'string', description: 'Hora de inicio o franja, por ejemplo "16:00" o "16:00–16:15"' }

export const TOOLS: ToolDef[] = [
  fn('identificar_tramite', 'Registra o cambia el trámite y/o el operador de origen. Si solo dice el operador, se asume portabilidad.', {
    tramite: { type: 'string', enum: ['portabilidad_postpago', 'linea_nueva_postpago'] },
    operador: { type: 'string', enum: ['Claro', 'Movistar', 'Bitel'] },
  }),
  fn('mostrar_planes', 'Muestra la tarjeta con los planes (precio, permanencia y penalidad).'),
  fn('elegir_plan', 'Registra o cambia el plan elegido.', { planId: { type: 'string', enum: PLANES.map((p) => p.id) } }, ['planId']),
  fn('mostrar_documentos', 'Muestra el checklist de documentos del trámite.'),
  fn('marcar_documento', 'Marca un documento como listo (o no) cuando el cliente dice que lo tiene.', {
    nombre: { type: 'string' }, listo: { type: 'boolean' },
  }, ['nombre', 'listo']),
  fn('mostrar_equipos', 'Muestra la tarjeta de equipos con su stock.'),
  fn('elegir_equipo', 'Registra o cambia el equipo: un id de equipo, "chip" (solo chip) o "pendiente" (lo decide en tienda). Sin stock devuelve error y alternativas.', {
    equipoId: { type: 'string', enum: [...EQUIPOS.map((e) => e.id), 'chip', 'pendiente'] },
  }, ['equipoId']),
  fn('consultar_franjas', 'Consulta las franjas libres de un día (agrupadas en mañana, tarde y noche).', { dia }, ['dia']),
  fn('mostrar_franjas', 'Muestra el calendario para que el cliente elija con un clic (opcionalmente abierto en un día).', { dia }),
  fn('elegir_horario', 'Valida y guarda el horario que pide el cliente (aún NO reserva).', { dia, franja }, ['dia', 'franja']),
  fn('reservar_cita', 'Reserva la cita, o la mueve si ya existe. Requiere confirmación explícita y todos los datos; si falta algo no reserva y devuelve "faltan".', {
    confirmado, dia, franja,
  }, ['confirmado']),
  fn('cancelar_cita', 'Cancela la cita reservada (conserva los demás datos). Solo tras confirmación explícita.', { confirmado }, ['confirmado']),
  fn('reiniciar_tramite', 'Borra los datos del trámite (y la cita, si hay) para empezar de cero. Solo si el cliente lo pide claramente y lo confirma.', { confirmado }, ['confirmado']),
  fn('consultar_caso', 'Consulta el estado del caso pendiente del cliente.', { numero: { type: 'string' } }),
  fn('derivar_a_asesor', 'Deja la consulta a un asesor humano de la tienda (temas fuera de alcance o sin datos).', {
    motivo: { type: 'string', description: 'Resumen corto de la consulta' },
  }, ['motivo']),
  fn('ofrecer_opciones', 'Muestra hasta 3 botones de respuesta rápida debajo de tu próximo mensaje.', {
    opciones: { type: 'array', items: { type: 'string' }, maxItems: 3 },
  }, ['opciones']),
]

/** Contexto de un turno: evita tarjetas repetidas y junta botones para el mensaje final. */
export type CtxTurno = { mostradas: Set<string>; opciones: string[]; cambios: number }
export const nuevoCtx = (): CtxTurno => ({ mostradas: new Set(), opciones: [], cambios: 0 })

const S = () => useDemo.getState()
const tienda = (tipo: MensajeNuevo['tipo'], contenido: Record<string, unknown>): MensajeNuevo => ({ autor: 'tienda', tipo, contenido })

function mostrar(ctx: CtxTurno, clave: string, m: MensajeNuevo) {
  if (ctx.mostradas.has(clave)) return
  ctx.mostradas.add(clave)
  S().ia.encolar([m])
}

const conConfirmacion = (args: Record<string, unknown>, accion: () => ResAccion): ResAccion =>
  args.confirmado === true
    ? accion()
    : { ok: false, error: 'Falta la confirmación explícita del cliente: muestra un resumen y pregúntale antes.' }

/** Estado compacto que ve el modelo (en el system prompt y tras cada tool). */
export function estadoParaModelo() {
  const s = S()
  const plan = PLANES.find((p) => p.id === s.planId)
  return {
    tramite: s.tramite,
    operador: s.cliente.operadorOrigen ?? null,
    plan: plan ? { id: plan.id, nombre: plan.nombre } : null,
    equipo: s.equipoId,
    equipoPedidoSinStock: s.equipoSinStock,
    horarioElegido: s.slotSel?.franja ? s.slotSel : null,
    cita: s.cita ? { dia: s.cita.dia, franja: s.cita.franja, estado: s.cita.estado } : null,
    documentos: s.docs,
    faltan: faltantes(datosReserva(s)),
    contrato: s.contrato.estado,
    ventaCerrada: s.ventaCerrada,
  }
}

const CAMBIAN = new Set(['identificar_tramite', 'elegir_plan', 'marcar_documento', 'elegir_equipo', 'elegir_horario', 'reservar_cita', 'cancelar_cita', 'reiniciar_tramite'])

export function ejecutarTool(nombre: string, argsJSON: string, ctx: CtxTurno): Record<string, unknown> {
  let args: Record<string, unknown> = {}
  try {
    const p = argsJSON ? JSON.parse(argsJSON) : {}
    if (p && typeof p === 'object' && !Array.isArray(p)) args = p
  } catch {
    return { ok: false, error: 'Argumentos inválidos (no es JSON).' }
  }
  const txt = (k: string, max = 40) => sanear(args[k], max)
  const s = S()
  let r: ResAccion

  switch (nombre) {
    case 'identificar_tramite': {
      const tr = txt('tramite')
      const tramite = tr === 'portabilidad_postpago' || tr === 'linea_nueva_postpago' ? (tr as Tramite) : undefined
      const operador: Operador | undefined = args.operador ? detectarOperador(txt('operador')) : undefined
      if (!tramite && !operador) { r = { ok: false, error: 'Indica un trámite u operador válido.', alternativas: { tramite: ['portabilidad_postpago', 'linea_nueva_postpago'], operador: ['Claro', 'Movistar', 'Bitel'] } }; break }
      r = s.accTramite(tramite, operador)
      break
    }
    case 'mostrar_planes':
      mostrar(ctx, 'planes', tienda('planes', { paso: 'c2', texto: 'Estos son los planes disponibles. La permanencia y la penalidad van a la vista, sin sorpresas.' }))
      r = { ok: true, mostrado: 'tarjeta de planes' }
      break
    case 'elegir_plan':
      r = s.accPlan(txt('planId', 10))
      break
    case 'mostrar_documentos': {
      if (!s.tramite) { r = { ok: false, error: 'Primero hay que saber el trámite.' }; break }
      if (!s.docs.length) s.accTramite(s.tramite)
      mostrar(ctx, 'docs', tienda('checklist', { paso: 'c3', texto: 'Para tu trámite necesitas esto. Márcalo si ya lo tienes a la mano:' }))
      r = { ok: true, documentos: S().docs }
      break
    }
    case 'marcar_documento':
      r = s.accDoc(txt('nombre', 80), args.listo !== false)
      break
    case 'mostrar_equipos':
      mostrar(ctx, 'equipos', tienda('equipos', { paso: 'c4', texto: '¿Quieres llevar un equipo con tu plan? Los que tienen stock se separan para tu cita.' }))
      r = { ok: true, equipos: EQUIPOS.map((e) => ({ id: e.id, nombre: e.nombre, detalle: e.detalle, precio: e.precio, stock: e.stock })) }
      break
    case 'elegir_equipo': {
      const id = txt('equipoId', 20)
      r = s.accEquipo(id)
      const e = EQUIPOS.find((x) => x.id === id)
      if (r.sinStock && e) {
        mostrar(ctx, `sinstock-${e.id}`, tienda('aviso', { tono: 'ambar', titulo: 'Sin stock en Plaza Norte por ahora', texto: `${e.nombre} · ${e.detalle}` }))
      }
      break
    }
    case 'consultar_franjas': {
      const d = normalizarDia(txt('dia'))
      r = d ? { ok: true, ...resumenFranjas(d, s.ia.ahora()) } : { ok: false, error: 'Día no válido.', alternativas: DIAS }
      break
    }
    case 'mostrar_franjas': {
      const d = args.dia ? normalizarDia(txt('dia')) : null
      if (d && !s.slotSel?.franja) s.setSlotSel({ dia: d, franja: '' })
      mostrar(ctx, 'franjas', tienda('franjas', { paso: 'c5', texto: s.cita ? 'Elige el nuevo horario para tu cita.' : 'Elige cuándo quieres venir. Así te atendemos a tu hora.' }))
      r = { ok: true, mostrado: 'calendario' }
      break
    }
    case 'elegir_horario':
      r = s.accHorario(txt('dia'), txt('franja'))
      break
    case 'reservar_cita':
      r = conConfirmacion(args, () => s.accReservar(args.dia ? txt('dia') : undefined, args.franja ? txt('franja') : undefined))
      if (r.ok && !r.sinCambios) mostrar(ctx, 'ticket', tienda('ticket', {}))
      break
    case 'cancelar_cita':
      r = conConfirmacion(args, () => s.accCancelar())
      break
    case 'reiniciar_tramite':
      r = conConfirmacion(args, () => s.accReiniciar())
      break
    case 'consultar_caso': {
      const caso = s.casos.find((c) => c.numero === NUMERO_CASO_CARLA)
      const digitos = txt('numero').replace(/\D/g, '')
      if (!caso) { r = { ok: false, error: 'No hay casos registrados a nombre del cliente.' }; break }
      // Solo el caso propio del cliente: nunca se muestran casos de otras personas
      if (digitos && !caso.numero.endsWith(digitos.slice(-4).padStart(4, '0'))) {
        r = { ok: false, error: 'No hay un caso con ese número a nombre del cliente.', alternativas: [caso.numero] }; break
      }
      mostrar(ctx, 'caso', tienda('estado_caso', { numero: caso.numero }))
      r = { ok: true, caso: { numero: caso.numero, estado: caso.estado, motivo: caso.motivo, responsable: caso.responsable, fechaCompromiso: caso.fechaCompromiso } }
      break
    }
    case 'derivar_a_asesor': {
      const motivo = txt('motivo', 120) || 'Consulta del cliente'
      mostrar(ctx, 'asesor', tienda('aviso', { tono: 'turquesa', titulo: 'Te contactará un asesor', texto: `Dejamos tu consulta a la tienda: “${motivo}”. Te escribirán por aquí.` }))
      s.toast(`Derivación de ${s.cliente.nombre}: ${motivo}`)
      r = { ok: true, derivado: true }
      break
    }
    case 'ofrecer_opciones': {
      const ops = Array.isArray(args.opciones) ? args.opciones.map((o) => sanear(o, 40)).filter(Boolean).slice(0, 3) : []
      ctx.opciones = ops
      r = ops.length ? { ok: true, opciones: ops } : { ok: false, error: 'Envía entre 1 y 3 opciones.' }
      break
    }
    default:
      r = { ok: false, error: `Herramienta desconocida: ${sanear(nombre, 40)}` }
  }

  if (r.ok && CAMBIAN.has(nombre)) ctx.cambios++
  const e = estadoParaModelo()
  return { ...r, faltan: e.faltan, cita: e.cita }
}
