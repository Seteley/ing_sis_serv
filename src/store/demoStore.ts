import { create } from 'zustand'
import type {
  Cita, CitaFila, Caso, Cliente, EstadoContrato, Mensaje, MensajeNuevo, Operador, Tramite,
} from '../types'
import {
  CASOS_INICIALES, CITAS_INICIALES, CLIENTE_INICIAL, DOCS_LINEA_NUEVA, DOCS_PORTABILIDAD, DIA_CITA,
  EQUIPOS, NUMERO_CASO_CARLA, PLANES, QUIZ, TURNOS_ANTES,
} from '../data/seed'
import { clasificar, detectarOperador, normalizar } from '../logic/intent'
import { responderDuda } from '../logic/contractQA'
import { fmtFecha, fmtHora } from '../logic/format'

export type ChatPaso =
  | 'c0' | 'c1_op' | 'c1_confirm' | 'c1_unknown' | 'c1_otro'
  | 'c2' | 'c3' | 'c4' | 'c4_alt' | 'c5' | 'c5_done' | 'c6' | 'c7' | 'c8'

export type Contrato = {
  estado: EstadoContrato
  horas: Partial<Record<EstadoContrato, string>>
  dudas: { pregunta: string; resuelta: boolean }[]
  respuestas: { pregunta: string; texto: string; resuelta: boolean }[]
  errores: number
}

export type Feedback = { ok: boolean; opcion: number; texto?: string } | null

type Toast = { id: number; texto: string }
type DatosCaso = { motivo: string; responsable: string; fechaISO: string }

export interface DemoState {
  cliente: Cliente
  tramite: Tramite | null
  planId: string | null
  equipoId: string | null | 'chip'
  equipoSinStock: string | null
  docs: { nombre: string; listo: boolean }[]
  cita: Cita | null
  citas: CitaFila[]
  contrato: Contrato
  ventaCerrada: boolean
  casos: Caso[]
  mensajes: Mensaje[]
  chatPaso: ChatPaso
  pendientes: number
  composerText: string
  diaChat: string
  reloj: number
  diaSimulado: boolean
  push: { id: number; texto: string } | null
  toasts: Toast[]
  flash: Record<string, number>
  slotSel: { dia: string; franja: string } | null
  // UI compartida
  contractOpen: boolean
  quizModo: boolean
  quizIdx: number
  quizIntento: number
  quizFeedback: Feedback
  dudaPensando: boolean
  dudaTexto: string
  qrScan: { id: string; fase: 'escaneando' | 'ok' } | null
  docsOpen: boolean
  qrOpen: boolean
  pendienteOpen: boolean
  cerrarOpen: boolean
  asesorTab: 'citas' | 'casos'
  casoDetalle: string | null
  demoStep: number
  ejecutando: boolean
  rapido: boolean

  enviarTextoCliente: (t: string) => void
  setComposerText: (t: string) => void
  elegirOpcion: (paso: string, valor: string) => void
  toggleDoc: (nombre: string) => void
  setSlotSel: (s: { dia: string; franja: string } | null) => void
  reservarCita: (dia: string, franja: string) => void
  simularDiaCita: () => void
  escanearQR: (citaId: string) => void
  escanearAnim: (citaId: string) => void
  avanzarCola: () => void
  llamarCliente: (citaId: string) => void
  enviarContrato: () => void
  abrirContrato: () => void
  cerrarContrato: () => void
  marcarContratoLeido: () => void
  preguntarContrato: (t: string) => void
  iniciarQuiz: () => void
  responderQuiz: (pregunta: number, opcion: number) => void
  confirmarContrato: () => void
  cerrarVenta: () => void
  registrarCaso: (d: DatosCaso) => void
  avanzarCaso: (numero?: string) => void
  confirmarCaso: (resuelto: boolean) => void
  consultarCaso: () => void
  reiniciarDemo: () => void
  setUI: (p: Partial<DemoState>) => void
  toast: (t: string) => void
  marcar: (k: string) => void
}

// ───────── infraestructura de tiempos ─────────
let gen = 0
let cursor = 0
let idc = 0
const nid = () => `m${++idc}`

const contratoInicial = (): Contrato => ({
  estado: 'no_enviado', horas: {}, dudas: [], respuestas: [], errores: 0,
})

const bienvenida = (): MensajeNuevo => ({
  autor: 'tienda', tipo: 'texto',
  contenido: {
    texto: '¡Hola! 👋 Soy el asistente de la Tienda Entel Plaza Norte. Cuéntame con tus palabras qué necesitas hacer en la tienda y te ayudo a llegar con todo listo.',
  },
})

function estadoInicial() {
  gen++
  cursor = 0
  const reloj = 10 * 60 + 30
  const b = bienvenida()
  return {
    cliente: { ...CLIENTE_INICIAL } as Cliente,
    tramite: null as Tramite | null,
    planId: null as string | null,
    equipoId: null as string | null | 'chip',
    equipoSinStock: null as string | null,
    docs: [] as { nombre: string; listo: boolean }[],
    cita: null as Cita | null,
    citas: CITAS_INICIALES.map((c) => ({ ...c })),
    contrato: contratoInicial(),
    ventaCerrada: false,
    casos: CASOS_INICIALES.map((c) => ({ ...c, historial: [...c.historial] })),
    mensajes: [{ ...b, id: nid(), hora: fmtHora(reloj), dia: 'Hoy' }] as Mensaje[],
    chatPaso: 'c0' as ChatPaso,
    pendientes: 0,
    composerText: '',
    diaChat: 'Hoy',
    reloj,
    diaSimulado: false,
    push: null as { id: number; texto: string } | null,
    toasts: [] as Toast[],
    flash: {} as Record<string, number>,
    slotSel: null as { dia: string; franja: string } | null,
    contractOpen: false,
    quizModo: false,
    quizIdx: 0,
    quizIntento: 0,
    quizFeedback: null as Feedback,
    dudaPensando: false,
    dudaTexto: '',
    qrScan: null as { id: string; fase: 'escaneando' | 'ok' } | null,
    docsOpen: false,
    qrOpen: false,
    pendienteOpen: false,
    cerrarOpen: false,
    asesorTab: 'citas' as 'citas' | 'casos',
    casoDetalle: null as string | null,
    demoStep: 1,
    ejecutando: false,
    rapido: false,
  }
}

export const useDemo = create<DemoState>()((set, get) => {
  // ───────── helpers internos ─────────
  const later = (fn: () => void, ms: number) => {
    const g = gen
    setTimeout(() => { if (g === gen) fn() }, ms)
  }
  const marcar = (k: string) => set((s) => ({ flash: { ...s.flash, [k]: Date.now() } }))
  const toast = (texto: string) => {
    const id = ++idc
    set((s) => ({ toasts: [...s.toasts, { id, texto }] }))
    later(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3800)
  }
  const tick = (n = 1) => set((s) => ({ reloj: s.reloj + n }))
  const addMsg = (m: MensajeNuevo) =>
    set((s) => ({
      reloj: s.reloj + 1,
      mensajes: [...s.mensajes, { ...m, id: nid(), hora: fmtHora(s.reloj), dia: s.diaChat }],
    }))
  const cli = (texto: string) => addMsg({ autor: 'cliente', tipo: 'texto', contenido: { texto } })

  const pushTienda = (msgs: MensajeNuevo[], thenPaso?: ChatPaso, after?: () => void) => {
    const fast = get().rapido
    let t = Math.max(Date.now(), cursor)
    set((s) => ({ pendientes: s.pendientes + msgs.length }))
    msgs.forEach((m, i) => {
      t += fast ? 40 : 800 + Math.random() * 700
      const last = i === msgs.length - 1
      later(() => {
        addMsg(m)
        set((s) => ({ pendientes: Math.max(0, s.pendientes - 1) }))
        if (last) {
          if (thenPaso) set({ chatPaso: thenPaso })
          after?.()
        }
      }, t - Date.now())
    })
    cursor = t
  }
  const texto = (t: string, extra: Partial<MensajeNuevo> = {}): MensajeNuevo => ({
    autor: 'tienda', tipo: 'texto', contenido: { texto: t }, ...extra,
  })

  const plan = () => PLANES.find((p) => p.id === get().planId) ?? null
  const equipo = () => EQUIPOS.find((e) => e.id === get().equipoId) ?? null
  const casoCarla = () => get().casos.find((c) => c.numero === NUMERO_CASO_CARLA) ?? null
  const setCaso = (numero: string, fn: (c: Caso) => Caso) =>
    set((s) => ({ casos: s.casos.map((c) => (c.numero === numero ? fn(c) : c)) }))
  const stamp = () => `${get().diaChat === 'Hoy' ? DIA_CITA : get().diaChat} · ${fmtHora(get().reloj)}`
  const setCitaFila = (id: string, patch: Partial<CitaFila>) =>
    set((s) => ({ citas: s.citas.map((c) => (c.id === id ? { ...c, ...patch } : c)) }))
  const setCita = (patch: Partial<Cita>) =>
    set((s) => (s.cita ? { cita: { ...s.cita, ...patch } } : {}))

  // ───────── mensajes de los pasos ─────────
  const msgConfirmTramite = (tr: Tramite, op?: Operador): MensajeNuevo => ({
    autor: 'tienda', tipo: 'botones', esIA: true,
    contenido: {
      paso: 'c1_confirm',
      texto: tr === 'portabilidad_postpago'
        ? `Entendí que quieres **traer tu número de ${op ?? 'tu operador'} a Entel** (portabilidad postpago). ¿Es correcto?`
        : 'Entendí que quieres **contratar una línea postpago nueva** con Entel. ¿Es correcto?',
      botones: ['Sí, es eso', 'No, es otra cosa'],
    },
  })
  const msgUnknown = (pre?: string): MensajeNuevo => ({
    autor: 'tienda', tipo: 'botones',
    contenido: {
      paso: 'c1_unknown',
      texto: pre ?? 'No estoy seguro de haberte entendido 🙂. ¿Cuál de estas opciones se parece más a lo que necesitas?',
      botones: ['Portabilidad (traer mi número)', 'Línea nueva postpago', 'Otro trámite'],
    },
  })
  const msgPlanes = (): MensajeNuevo => ({
    autor: 'tienda', tipo: 'planes',
    contenido: { paso: 'c2', texto: 'Estos son los planes disponibles. Te mostramos desde ya la permanencia y la penalidad, para que no haya sorpresas.' },
  })
  const msgDocs = (): MensajeNuevo => ({
    autor: 'tienda', tipo: 'checklist',
    contenido: {
      paso: 'c3',
      texto: get().tramite === 'linea_nueva_postpago'
        ? 'Para tu línea nueva necesitas esto. Márcalo si ya lo tienes a la mano:'
        : 'Para tu portabilidad necesitas esto. Márcalo si ya lo tienes a la mano:',
    },
  })
  const msgEquipos = (t = '¿Quieres llevar un equipo con tu plan?'): MensajeNuevo => ({
    autor: 'tienda', tipo: 'equipos', contenido: { paso: 'c4', texto: t },
  })
  const msgFranjas = (): MensajeNuevo => ({
    autor: 'tienda', tipo: 'franjas',
    contenido: { paso: 'c5', texto: 'Elige cuándo quieres venir. Así te atendemos a tu hora.' },
  })
  const irAConfirmar = (tr: Tramite, op?: Operador) => {
    set((s) => ({ tramite: tr, cliente: { ...s.cliente, operadorOrigen: op ?? s.cliente.operadorOrigen } }))
    pushTienda([msgConfirmTramite(tr, op)], 'c1_confirm')
  }
  const avanzarAPlanes = () => pushTienda([msgPlanes()], 'c2')
  const confirmarStock = (id: string) => {
    const e = EQUIPOS.find((x) => x.id === id)!
    set({ equipoId: id })
    pushTienda([texto(`**Stock confirmado ✅** Separamos tu ${e.nombre} para tu cita.`), msgFranjas()], 'c5')
  }

  const ES_SI = (n: string) => /^(si\b|sí\b|es eso|correcto|ok\b|dale|claro|exacto|asi es)/.test(n)
  const ES_NO = (n: string) => /^no\b/.test(n)
  const mencionaCaso = (n: string) => /0147|caso|estado/.test(n)

  return {
    ...estadoInicial(),
    marcar, toast,
    setUI: (p) => set(p as any),
    setComposerText: (t) => set({ composerText: t }),
    setSlotSel: (s) => set({ slotSel: s }),

    // ═════════ CHAT ═════════
    enviarTextoCliente: (raw) => {
      const t = raw.trim()
      if (!t) return
      const s = get()
      cli(t)
      set({ composerText: '' })
      const n = normalizar(t)
      const caso = casoCarla()

      // Mi Caso (S5)
      if (caso) {
        if (caso.estado === 'resuelto' && (ES_SI(n) || /^aun no|^no\b/.test(n))) {
          get().confirmarCaso(ES_SI(n)); return
        }
        if (mencionaCaso(n)) { get().consultarCaso(); return }
      }

      switch (s.chatPaso) {
        case 'c0': case 'c1_unknown': case 'c1_otro': {
          if (s.chatPaso === 'c1_otro' && n.includes('volver')) {
            pushTienda([bienvenida()], 'c0'); return
          }
          if (n.includes('otro tramite')) {
            pushTienda([{ autor: 'tienda', tipo: 'botones', contenido: {
              paso: 'c1_otro',
              texto: 'Por ahora este asistente te ayuda con portabilidad y líneas postpago nuevas. Para otros trámites puedes acercarte directamente a la tienda.',
              botones: ['Volver al inicio'],
            } }], 'c1_otro')
            return
          }
          const r = clasificar(t)
          if (r.tramite === 'portabilidad_postpago') {
            set((st) => ({ cliente: { ...st.cliente, textoLibreInicial: st.cliente.textoLibreInicial ?? t } }))
            if (r.operador) irAConfirmar(r.tramite, r.operador)
            else {
              set({ tramite: r.tramite })
              pushTienda([{ autor: 'tienda', tipo: 'botones', contenido: {
                paso: 'c1_op', texto: '¿De qué operador vienes?', botones: ['Claro', 'Movistar', 'Bitel'],
              } }], 'c1_op')
            }
          } else if (r.tramite === 'linea_nueva_postpago') {
            set((st) => ({ cliente: { ...st.cliente, textoLibreInicial: st.cliente.textoLibreInicial ?? t } }))
            irAConfirmar(r.tramite)
          } else {
            pushTienda([msgUnknown()], 'c1_unknown')
          }
          return
        }
        case 'c1_op': {
          const op = detectarOperador(t)
          if (op) irAConfirmar('portabilidad_postpago', op)
          else pushTienda([{ autor: 'tienda', tipo: 'botones', contenido: {
            paso: 'c1_op', texto: 'Disculpa, no capté el operador. ¿De cuál vienes?', botones: ['Claro', 'Movistar', 'Bitel'],
          } }], 'c1_op')
          return
        }
        case 'c1_confirm': {
          if (ES_SI(n)) {
            const tr = get().tramite ?? 'portabilidad_postpago'
            set({
              docs: (tr === 'linea_nueva_postpago' ? DOCS_LINEA_NUEVA : DOCS_PORTABILIDAD).map((d) => ({ nombre: d, listo: false })),
            })
            avanzarAPlanes()
          } else if (ES_NO(n)) {
            set({ tramite: null })
            pushTienda([msgUnknown('Sin problema. ¿Cuál de estas opciones se parece más a lo que necesitas?')], 'c1_unknown')
          } else {
            pushTienda([texto('Solo para estar seguros: ¿es lo que quieres hacer? Responde Sí o No.')], 'c1_confirm')
          }
          return
        }
        case 'c4_alt': {
          if (ES_SI(n) || n.includes('separ')) confirmarStock('eqA')
          else pushTienda([msgEquipos('Estas son las opciones. Los equipos con stock se pueden separar para tu cita.')], 'c4')
          return
        }
        case 'c2': case 'c3': case 'c4': case 'c5':
          pushTienda([texto('Para seguir, elige una de las opciones de arriba 😉')])
          return
        case 'c5_done':
          pushTienda([texto('Anotado. Si necesitas cambiar la hora, un asesor te lo confirma por aquí.')])
          return
        default:
          pushTienda([texto('Gracias por escribirnos. Tu asesor en tienda ya tiene tu caso.')])
      }
    },

    elegirOpcion: (paso, valor) => {
      const s = get()
      if (paso === 'plan') {
        const p = PLANES.find((x) => x.id === valor)!
        cli(`Elijo el ${p.nombre}`)
        set({ planId: p.id })
        pushTienda([msgDocs()], 'c3')
      } else if (paso === 'docs_ok') {
        cli('Listo')
        const faltan = s.docs.some((d) => !d.listo)
        pushTienda([
          texto(faltan
            ? 'Anotado. Te lo recordaremos el día de tu cita para que no tengas que volver 😉'
            : '¡Perfecto! Tienes todo lo necesario ✅'),
          msgEquipos(),
        ], 'c4')
      } else if (paso === 'equipo') {
        if (valor === 'chip') {
          cli('Solo el chip')
          set({ equipoId: 'chip' })
          pushTienda([texto('Perfecto, solo el chip. Lo tendremos listo para tu cita.'), msgFranjas()], 'c5')
          return
        }
        const e = EQUIPOS.find((x) => x.id === valor)!
        cli(`Quiero el ${e.nombre}`)
        if (!e.stock) {
          set({ equipoSinStock: e.nombre })
          pushTienda([
            { autor: 'tienda', tipo: 'aviso', contenido: { tono: 'ambar', titulo: 'Sin stock en Plaza Norte por ahora', texto: `${e.nombre} · ${e.detalle}` } },
            { autor: 'tienda', tipo: 'botones', contenido: {
              paso: 'c4_alt',
              texto: `El ${e.nombre} no está disponible en esta tienda. Te sugiero el **Smartphone A**, similar y con stock. ¿Lo separamos?`,
              botones: ['Sí, sepáralo', 'Ver otros'],
            } },
          ], 'c4_alt')
        } else confirmarStock(e.id)
      }
    },

    toggleDoc: (nombre) =>
      set((s) => ({ docs: s.docs.map((d) => (d.nombre === nombre ? { ...d, listo: !d.listo } : d)) })),

    reservarCita: (dia, franja) => {
      const s = get()
      if (s.chatPaso !== 'c5' || s.cita) return
      const p = plan()!
      cli(`Reservo el ${dia}, ${franja}`)
      const hora = franja.split('–')[0]
      const tr: Tramite = s.tramite ?? 'portabilidad_postpago'
      const cita: Cita = {
        id: 'cita-carla', clienteId: s.cliente.id, tramite: tr,
        dia: `${dia} nov`, franja, planId: p.id,
        equipoId: s.equipoId === 'chip' ? null : s.equipoId,
        documentos: s.docs, estado: 'reservada', turnosAntes: TURNOS_ANTES,
      }
      const fila: CitaFila = {
        id: 'cita-carla', hora, cliente: s.cliente.nombre, estado: 'reservada', nueva: true,
        tramite: tr === 'portabilidad_postpago' ? `Portabilidad desde ${s.cliente.operadorOrigen ?? 'otro operador'}` : 'Línea nueva',
      }
      set((st) => ({ cita, citas: [...st.citas, fila].sort((a, b) => a.hora.localeCompare(b.hora)) }))
      marcar('cita-carla')
      toast(`Nueva cita: ${s.cliente.nombre} · ${hora}`)
      pushTienda([
        { autor: 'tienda', tipo: 'ticket', contenido: {} },
        texto('¡Listo! Te escribiremos el día de tu cita. Si necesitas cambiar la hora, escríbeme aquí.'),
      ], 'c5_done')
    },

    simularDiaCita: () => {
      const s = get()
      if (!s.cita || s.diaSimulado) return
      const hora = s.cita.franja.split('–')[0]
      const faltan = s.cita.documentos.filter((d) => !d.listo).map((d) => d.nombre)
      const tx = `Hoy es tu cita a las ${hora}. Al llegar, te atendemos en ~5 min`
      set({ diaSimulado: true, diaChat: DIA_CITA, reloj: 15 * 60 + 50, push: { id: ++idc, texto: tx } })
      const pid = get().push!.id
      later(() => { if (get().push?.id === pid) set({ push: null }) }, 4000)
      const msgs: MensajeNuevo[] = [{ autor: 'tienda', tipo: 'aviso', contenido: { tono: 'turquesa', titulo: 'Tienda Entel', texto: tx + '.' } }]
      if (faltan.length) msgs.push(texto(`Recuerda traer: ${faltan.join(', ')}.`))
      pushTienda(msgs, 'c6')
    },

    escanearQR: (citaId) => {
      const s = get()
      const fila = s.citas.find((c) => c.id === citaId)
      if (!fila || fila.estado !== 'reservada') return
      if (citaId !== 'cita-carla') {
        setCitaFila(citaId, { estado: 'en_tienda' }); marcar(citaId); return
      }
      if (!s.diaSimulado) set({ diaSimulado: true, diaChat: DIA_CITA })
      set({ reloj: 15 * 60 + 58 })
      setCitaFila(citaId, { estado: 'en_tienda', nueva: false })
      setCita({ estado: 'en_tienda', turnosAntes: TURNOS_ANTES })
      marcar(citaId)
      toast('Llegada registrada: Carla Mendoza')
      pushTienda([texto(`Registramos tu llegada ✅ Faltan **${TURNOS_ANTES} turnos**. Puedes esperar cerca; te avisamos aquí.`)], 'c7')
    },

    escanearAnim: (citaId) => {
      if (get().qrScan) return
      set({ qrScan: { id: citaId, fase: 'escaneando' } })
      const fast = get().rapido
      later(() => {
        get().escanearQR(citaId)
        set({ qrScan: { id: citaId, fase: 'ok' } })
        later(() => set({ qrScan: null, qrOpen: false }), fast ? 100 : 1600)
      }, fast ? 100 : 1200)
    },

    avanzarCola: () => {
      const s = get()
      if (!s.cita || s.cita.estado !== 'en_tienda' || (s.cita.turnosAntes ?? 0) <= 0) return
      const n = (s.cita.turnosAntes ?? 0) - 1
      setCita({ turnosAntes: n })
      tick(2)
      setCitaFila('a3', { estado: 'atendida' }); marcar('a3')
      pushTienda([texto(n === 1
        ? 'Falta **1 turno**.'
        : 'Eres el **siguiente**. Luis te llamará en un momento.')])
    },

    llamarCliente: (citaId) => {
      const s = get()
      if (citaId !== 'cita-carla' || !s.cita || s.cita.estado !== 'en_tienda' || (s.cita.turnosAntes ?? 0) > 0) return
      setCita({ estado: 'en_atencion', modulo: 'Módulo 4' })
      setCitaFila(citaId, { estado: 'en_atencion' }); marcar(citaId); marcar('ficha')
      tick(2)
      pushTienda([{ autor: 'tienda', tipo: 'aviso', contenido: {
        tono: 'naranja',
        texto: '**Es tu turno.** Acércate al **Módulo 4** con Luis. Ya tiene tu caso: no necesitas repetirlo.',
      } }], 'c7')
    },

    // ═════════ CONTRATO ═════════
    enviarContrato: () => {
      const s = get()
      if (!s.cita || s.cita.estado !== 'en_atencion' || s.contrato.estado === 'confirmado') return
      if (s.contrato.estado === 'no_enviado') {
        set((st) => ({ contrato: { ...st.contrato, estado: 'enviado', horas: { ...st.contrato.horas, enviado: fmtHora(st.reloj) } } }))
      }
      tick(1)
      marcar('contrato')
      toast('Contrato enviado a Carla')
      pushTienda([{ autor: 'tienda', tipo: 'contrato', contenido: {} }], 'c8')
    },
    marcarContratoLeido: () => {
      const c = get().contrato
      if (c.estado !== 'enviado') return
      set((st) => ({ contrato: { ...st.contrato, estado: 'leido', horas: { ...st.contrato.horas, leido: fmtHora(st.reloj) } } }))
      marcar('contrato')
    },
    abrirContrato: () => {
      set({ contractOpen: true })
      tick(1)
      get().marcarContratoLeido()
    },
    cerrarContrato: () => set({ contractOpen: false }),
    preguntarContrato: (t) => {
      const q = t.trim()
      const s = get()
      if (!q || s.dudaPensando) return
      const p = plan(); const e = equipo()
      const r = responderDuda(q, p?.precioMensual ?? 69.9, p?.penalidadEquipo ?? 480, e?.nombre ?? 'equipo')
      set({ dudaPensando: true })
      later(() => {
        set((st) => ({
          dudaPensando: false,
    dudaTexto: '',
          contrato: {
            ...st.contrato,
            dudas: [...st.contrato.dudas, { pregunta: q, resuelta: r.resuelta }],
            respuestas: [...st.contrato.respuestas, { pregunta: q, texto: r.texto, resuelta: r.resuelta }],
          },
        }))
        marcar('contrato')
      }, get().rapido ? 60 : 1000)
    },
    iniciarQuiz: () => {
      const s = get()
      set({ quizModo: true, quizIdx: 0, quizIntento: 0, quizFeedback: null })
      if (s.contrato.estado === 'enviado' || s.contrato.estado === 'leido') {
        set((st) => ({ contrato: { ...st.contrato, estado: 'respondiendo', horas: { ...st.contrato.horas, respondiendo: fmtHora(st.reloj) } } }))
        marcar('contrato')
      }
    },
    responderQuiz: (pregunta, opcion) => {
      const s = get()
      if (s.quizFeedback || pregunta !== s.quizIdx || pregunta > 2) return
      const q = QUIZ[pregunta]
      const pen = plan()?.penalidadEquipo ?? 480
      tick(1)
      if (opcion === q.correcta) {
        set({ quizFeedback: { ok: true, opcion } })
        later(() => {
          set((st) => ({ quizIdx: st.quizIdx + 1, quizFeedback: null, quizIntento: 0 }))
          marcar('contrato')
        }, get().rapido ? 120 : 900)
      } else {
        set((st) => ({
          quizFeedback: { ok: false, opcion, texto: q.explicacion.replace('{pen}', String(pen)) },
          contrato: { ...st.contrato, errores: st.contrato.errores + 1 },
        }))
        marcar('contrato')
        later(() => set((st) => ({ quizFeedback: null, quizIntento: st.quizIntento + 1 })), get().rapido ? 200 : 1700)
      }
    },
    confirmarContrato: () => {
      const s = get()
      if (s.quizIdx < 3 || s.contrato.estado === 'confirmado') return
      tick(1)
      set((st) => ({
        contractOpen: false, quizModo: false,
        contrato: { ...st.contrato, estado: 'confirmado', horas: { ...st.contrato.horas, confirmado: fmtHora(st.reloj) } },
      }))
      marcar('contrato'); marcar('actionbar')
      toast('Carla confirmó que entendió las condiciones')
      pushTienda([texto(`Gracias, ${s.cliente.nombre.split(' ')[0]}. Tu asesor ya puede cerrar tu contratación. Guardamos este resumen en **Mis documentos**.`)], 'c8')
    },
    cerrarVenta: () => {
      const s = get()
      if (s.contrato.estado !== 'confirmado' || s.ventaCerrada) return
      tick(1)
      set({ ventaCerrada: true, cerrarOpen: false })
      setCita({ estado: 'atendida' })
      setCitaFila('cita-carla', { estado: 'atendida' }); marcar('cita-carla')
      toast('Venta cerrada')
      pushTienda([texto(`🎉 ¡Bienvenida a Entel, ${s.cliente.nombre.split(' ')[0]}! Tu portabilidad está en proceso; tu línea quedará activa en las próximas horas (dato de ejemplo).`)], 'c8')
    },

    // ═════════ MI CASO ═════════
    registrarCaso: ({ motivo, responsable, fechaISO }) => {
      if (casoCarla()) { set({ pendienteOpen: false }); return }
      tick(1)
      const fecha = fmtFecha(fechaISO)
      const caso: Caso = {
        numero: NUMERO_CASO_CARLA, clienteId: get().cliente.id, clienteNombre: get().cliente.nombre,
        motivo, responsable, fechaCompromiso: fecha, estado: 'registrado', semaforo: 'verde',
        historial: [{ estado: 'registrado', fecha: stamp() }],
      }
      set((st) => ({ casos: [...st.casos, caso], pendienteOpen: false }))
      marcar('casos')
      toast('Caso enviado al WhatsApp de Carla')
      pushTienda([{ autor: 'tienda', tipo: 'caso', contenido: { numero: caso.numero } }])
    },
    avanzarCaso: (numero = NUMERO_CASO_CARLA) => {
      const c = get().casos.find((x) => x.numero === numero)
      if (!c) return
      const sig = c.estado === 'registrado' ? 'en_proceso' : c.estado === 'en_proceso' ? 'resuelto' : null
      if (!sig) return
      tick(2)
      setCaso(numero, (x) => ({ ...x, estado: sig, historial: [...x.historial, { estado: sig, fecha: stamp() }] }))
      marcar('casos'); marcar(numero)
      if (numero === NUMERO_CASO_CARLA && sig === 'resuelto') {
        pushTienda([{ autor: 'tienda', tipo: 'confirmar_caso', contenido: {
          numero, texto: 'Luis marcó tu caso como resuelto. ¿Quedó todo bien?', botones: ['Sí, quedó resuelto', 'Aún no'],
        } }])
      }
    },
    confirmarCaso: (resuelto) => {
      const c = casoCarla()
      if (!c || c.estado !== 'resuelto') return
      tick(1)
      if (resuelto) {
        setCaso(c.numero, (x) => ({ ...x, estado: 'cerrado', historial: [...x.historial, { estado: 'cerrado', fecha: stamp() }] }))
        pushTienda([texto(`¡Gracias, Carla! Cerramos tu caso ${c.numero}. Que disfrutes tu línea Entel.`)])
      } else {
        setCaso(c.numero, (x) => ({ ...x, estado: 'en_proceso', historial: [...x.historial, { estado: 'en_proceso', fecha: stamp() }] }))
        pushTienda([texto('Gracias por avisarnos. Luis lo revisará y te escribirá hoy.')])
      }
      marcar('casos'); marcar(c.numero)
    },
    consultarCaso: () => {
      const c = casoCarla()
      if (!c) return
      pushTienda([{ autor: 'tienda', tipo: 'estado_caso', contenido: { numero: c.numero } }])
    },

    reiniciarDemo: () => {
      set({ ...estadoInicial() })
    },
  }
})

export const planActual = () => PLANES.find((p) => p.id === useDemo.getState().planId) ?? null
export const equipoActual = () => EQUIPOS.find((e) => e.id === useDemo.getState().equipoId) ?? null
