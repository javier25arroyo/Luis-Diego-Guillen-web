import type { ReactNode } from 'react'

/**
 * Convierte marcadores `_palabra clave_` en <em class="accent-em"> para
 * resaltar términos en cursiva + color de acento. Uso: emphasize('Pensar _la ciencia_').
 */
export function emphasize(text: string): ReactNode {
  const parts = text.split(/_(.+?)_/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => (i % 2 === 1 ? <em key={i} className="accent-em">{part}</em> : part))
}
