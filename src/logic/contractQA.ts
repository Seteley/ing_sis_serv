import { normalizar } from './intent'

export type Respuesta = { texto: string; resuelta: boolean }

const has = (n: string, ks: string[]) => ks.some((k) => n.includes(k))

export function responderDuda(pregunta: string, precio: number, penalidad: number, equipo: string): Respuesta {
  const n = normalizar(pregunta)
  if (has(n, ['me voy', 'cancelar', 'dar de baja', 'antes', '6 meses', 'meses'])) {
    return { resuelta: true, texto: `Si te das de baja antes de los 12 meses, pagas lo que falte del equipo, hasta S/ ${penalidad}. Por ejemplo, a los 6 meses pagarías alrededor de la mitad (dato de ejemplo).` }
  }
  if (has(n, ['subir', 'precio', 'aumentar', 'mas caro'])) {
    return { resuelta: true, texto: `El precio de tu plan es S/ ${precio.toFixed(2)} al mes. Tu recibo solo puede subir si usas servicios con costo adicional, como roaming o servicios de terceros.` }
  }
  if (has(n, ['roaming', 'extranjero', 'viaje'])) {
    return { resuelta: true, texto: 'Roaming es usar tu línea fuera del Perú. Se cobra aparte según el país; si no viajas, no se cobra.' }
  }
  if (has(n, ['terceros', 'suscripcion'])) {
    return { resuelta: true, texto: 'Son servicios de otras empresas que se cobran en tu recibo, como suscripciones. Solo se cobran si tú los activas.' }
  }
  if (has(n, ['equipo', 'celular', 'penalidad'])) {
    return { resuelta: true, texto: `El ${equipo} está asociado a tu permanencia: si te vas antes de 12 meses, pagas lo que falte del equipo.` }
  }
  return { resuelta: false, texto: 'Buena pregunta. Esa duda la resuelve tu asesor Luis antes de firmar; ya le dejamos tu pregunta.' }
}
