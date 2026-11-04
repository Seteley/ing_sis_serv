export function notaAsesor(op: string | undefined, datosAltos: boolean, sinStock: string | null, elegido: string | null): string {
  let t = op ? `Viene de ${op} y quiere conservar su número.` : 'Quiere una línea postpago nueva.'
  if (datosAltos) t += ' Usa mucho datos y redes.'
  if (sinStock && elegido) t += ` Pidió el ${sinStock} (sin stock) y aceptó el ${elegido}.`
  return t
}
