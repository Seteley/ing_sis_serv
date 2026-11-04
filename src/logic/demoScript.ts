import { useDemo } from '../store/demoStore'
import { MOTIVOS_CASO, NUMERO_CASO_CARLA, QUIZ } from '../data/seed'
import type { ServicioId } from '../components/common/Chips'

const S = () => useDemo.getState()

export type Vista = 'cliente' | 'asesor' | null
export type Paso = {
  n: number
  titulo: string
  texto: string
  chips: ServicioId[]
  problemas: string[]
  vista: () => Vista
  hecho: () => boolean
  ejecutar: () => Promise<void>
}

class Cancelado extends Error {}
const sleep = (ms: number) =>
  new Promise<void>((res, rej) => {
    setTimeout(() => {
      if (!S().ejecutando) rej(new Cancelado())
      else res()
    }, S().rapido ? 15 : ms)
  })
const until = async (cond: () => boolean, max = 15000) => {
  const t0 = Date.now()
  while (!cond()) {
    if (Date.now() - t0 > max) return
    await sleep(40)
  }
}
const waitChat = async () => { await sleep(80); await until(() => S().pendientes === 0); await sleep(350) }
const escribir = async (texto: string, set: (t: string) => void) => {
  for (let i = 1; i <= texto.length; i++) {
    set(texto.slice(0, i))
    await sleep(S().rapido ? 0 : 32)
  }
  await sleep(300)
}

const DOCS_PASO = ['c4', 'c4_alt', 'c5', 'c5_done', 'c6', 'c7', 'c8']

export const PASOS: Paso[] = [
  {
    n: 1, titulo: 'Carla lo dice con sus palabras',
    texto: 'Carla escribe lo que necesita como se lo diría a una persona. El asistente entiende que es una portabilidad desde Claro, sin que ella conozca el nombre del trámite.',
    chips: ['S1'], problemas: ['P4'], vista: () => 'cliente', hecho: () => S().docs.length > 0,
    ejecutar: async () => {
      await escribir('hola, me quiero pasar de Claro pero sin perder mi número', S().setComposerText)
      S().enviarTextoCliente(S().composerText)
      await waitChat(); await sleep(700)
      S().enviarTextoCliente('Sí, es eso')
      await waitChat()
    },
  },
  {
    n: 2, titulo: 'Elige su plan viendo las condiciones',
    texto: 'Desde el primer momento ve el precio, la permanencia (12 meses) y la penalidad del equipo. Nada de sorpresas al firmar.',
    chips: ['S1'], problemas: ['P5'], vista: () => 'cliente', hecho: () => !!S().planId,
    ejecutar: async () => { await sleep(700); S().elegirOpcion('plan', 'p69'); await waitChat() },
  },
  {
    n: 3, titulo: 'Sabe qué llevar antes de salir',
    texto: 'Recibe la lista exacta de documentos y marca los que ya tiene. Si algo falta, la tienda se lo recuerda el día de la cita.',
    chips: ['S1'], problemas: ['P4'], vista: () => 'cliente', hecho: () => DOCS_PASO.includes(S().chatPaso),
    ejecutar: async () => {
      for (const d of S().docs) { await sleep(550); S().toggleDoc(d.nombre) }
      await sleep(600); S().elegirOpcion('docs_ok', ''); await waitChat()
    },
  },
  {
    n: 4, titulo: 'Su equipo está separado',
    texto: 'Pide el Smartphone B, que no tiene stock en Plaza Norte. En vez de enterarse en el mostrador, el chat le ofrece una alternativa y la separa.',
    chips: ['S1'], problemas: ['P4'], vista: () => 'cliente', hecho: () => S().equipoId !== null,
    ejecutar: async () => {
      await sleep(600); S().elegirOpcion('equipo', 'eqB'); await waitChat(); await sleep(800)
      S().enviarTextoCliente('Sí, sepáralo'); await waitChat()
    },
  },
  {
    n: 5, titulo: 'Reserva su hora',
    texto: 'Elige un horario libre y recibe su cita con un QR. La cita aparece de inmediato en la agenda del asesor.',
    chips: ['S1'], problemas: ['P1', 'P2'], vista: () => 'cliente', hecho: () => !!S().cita,
    ejecutar: async () => {
      await sleep(500); S().setSlotSel({ dia: 'Sáb 07', franja: '' })
      await sleep(700); S().setSlotSel({ dia: 'Sáb 07', franja: '16:00–16:15' })
      await sleep(800); S().reservarCita('Sáb 07', '16:00–16:15'); await waitChat()
    },
  },
  {
    n: 6, titulo: 'El día de la cita',
    texto: 'El celular de Carla recibe un aviso con la espera estimada. Sabe cuándo llegar y no necesita hacer cola ni sacar ticket.',
    chips: ['S1'], problemas: ['P1', 'P2'], vista: () => 'cliente', hecho: () => S().diaSimulado,
    ejecutar: async () => { await sleep(500); S().simularDiaCita(); await waitChat() },
  },
  {
    n: 7, titulo: 'Llega y no cuenta su caso de nuevo',
    texto: 'Luis escanea el QR de Carla: queda registrada su llegada y ella ve cuántos turnos faltan. Cuando la llama, Luis ya tiene la ficha del caso cargada.',
    chips: ['S2'], problemas: ['P3'], vista: () => 'asesor',
    hecho: () => ['en_atencion', 'atendida'].includes(S().cita?.estado ?? ''),
    ejecutar: async () => {
      S().setUI({ asesorTab: 'citas', qrOpen: true }); await sleep(1000)
      S().escanearAnim('cita-carla'); await until(() => S().qrScan === null); await waitChat(); await sleep(500)
      while ((S().cita?.turnosAntes ?? 0) > 0) { S().avanzarCola(); await waitChat(); await sleep(400) }
      await sleep(500); S().llamarCliente('cita-carla'); await waitChat()
    },
  },
  {
    n: 8, titulo: 'Firma entendiendo',
    texto: 'Luis envía el resumen del contrato. Carla lo lee en lenguaje simple, le pregunta al asistente qué pasa si se va a los 6 meses y responde 3 preguntas de comprensión.',
    chips: ['S4'], problemas: ['P5'], vista: () => 'cliente',
    hecho: () => S().quizIdx >= 3 || S().contrato.estado === 'confirmado',
    ejecutar: async () => {
      S().enviarContrato(); await waitChat(); await sleep(600)
      S().abrirContrato(); await sleep(1100)
      const q = '¿y si me voy a los 6 meses?'
      await escribir(q, (t) => S().setUI({ dudaTexto: t }))
      S().preguntarContrato(q); S().setUI({ dudaTexto: '' })
      await until(() => S().contrato.respuestas.length > 0 && !S().dudaPensando); await sleep(1800)
      S().iniciarQuiz()
      for (let i = 0; i < 3; i++) {
        await sleep(900); S().responderQuiz(i, QUIZ[i].correcta)
        await until(() => S().quizIdx > i)
      }
      await sleep(600)
    },
  },
  {
    n: 9, titulo: 'Recién ahí se cierra la venta',
    texto: 'Carla confirma que entendió las condiciones. Solo entonces se habilita “Cerrar venta” en la pantalla de Luis.',
    chips: ['S4'], problemas: ['P5'], vista: () => 'asesor', hecho: () => S().ventaCerrada,
    ejecutar: async () => {
      S().confirmarContrato(); await waitChat(); await sleep(1400)
      S().setUI({ cerrarOpen: true }); await sleep(1200)
      S().cerrarVenta(); await waitChat()
    },
  },
  {
    n: 10, titulo: 'Lo pendiente tiene dueño y fecha',
    texto: 'Queda un trámite pendiente. Luis lo registra y Carla recibe un número de caso, un responsable y una fecha. Puede consultar el estado cuando quiera y el caso solo se cierra con su confirmación.',
    chips: ['S5'], problemas: ['P6'],
    vista: () => (S().casos.some((c) => c.numero === NUMERO_CASO_CARLA) ? 'cliente' : 'asesor'),
    hecho: () => S().casos.find((c) => c.numero === NUMERO_CASO_CARLA)?.estado === 'cerrado',
    ejecutar: async () => {
      S().setUI({ asesorTab: 'citas', pendienteOpen: true }); await sleep(1800)
      S().registrarCaso({ motivo: MOTIVOS_CASO[0], responsable: 'Luis Paredes', fechaISO: '2026-11-10' })
      S().setUI({ asesorTab: 'casos' }); await waitChat(); await sleep(900)
      S().enviarTextoCliente('Consultar mi caso'); await waitChat(); await sleep(800)
      S().avanzarCaso(); await waitChat(); await sleep(1000)
      S().avanzarCaso(); await waitChat(); await sleep(1100)
      S().enviarTextoCliente('Sí, quedó resuelto'); await waitChat()
    },
  },
  {
    n: 11, titulo: 'Resultado',
    texto: 'El cliente se fue con su línea activa y un pendiente controlado, en una sola visita.',
    chips: [], problemas: [], vista: () => null, hecho: () => false,
    ejecutar: async () => {},
  },
]

/** Ejecuta un paso con animaciones. */
export async function ejecutarPaso(n: number) {
  if (S().ejecutando) return
  useDemo.setState({ ejecutando: true })
  try { await PASOS[n - 1].ejecutar() } catch (e) { if (!(e instanceof Cancelado)) console.error(e) }
  if (S().ejecutando) useDemo.setState({ ejecutando: false })
}

/** Va a un paso: si salta adelante o atrás, reconstruye el estado de forma rápida. */
export async function irAPaso(target: number) {
  const t = Math.max(1, Math.min(11, target))
  if (S().ejecutando) return
  if (t < S().demoStep) S().reiniciarDemo()
  useDemo.setState({ ejecutando: true, rapido: true })
  try {
    for (let k = 1; k < t; k++) {
      if (!PASOS[k - 1].hecho()) await PASOS[k - 1].ejecutar()
    }
  } catch (e) { if (!(e instanceof Cancelado)) console.error(e) }
  if (S().ejecutando) {
    S().setUI({ qrOpen: false, cerrarOpen: false, pendienteOpen: false, contractOpen: S().contrato.estado !== 'confirmado' && S().quizIdx >= 3 })
    useDemo.setState({ ejecutando: false, rapido: false, demoStep: t })
  }
}
