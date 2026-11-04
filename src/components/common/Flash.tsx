import type { ReactNode } from 'react'
import { useDemo } from '../../store/demoStore'

/** Resalta en amarillo 1 s cada vez que cambia `flash[k]` */
export function Flash({ k, className = '', children }: { k: string; className?: string; children: ReactNode }) {
  const t = useDemo((s) => s.flash[k])
  return (
    <div key={t ?? 0} className={`${className} ${t ? 'flash' : ''}`}>
      {children}
    </div>
  )
}
