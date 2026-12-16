// Cuánto de una imagen se puede perder al recortarla para llenar su marco
// antes de pasar a mostrarla completa sobre un fondo desenfocado de sí misma
// (el tratamiento de la imagen del chimpancé en Summa). Con 0.3, una foto 4:3
// o 3:2 en un marco 16:9 se sigue recortando (pierde 25 % o menos); una
// vertical o cuadrada, que perdería 44 % o más, se muestra completa.
export const MAX_CROP = 0.3

// Estas ilustraciones de Summa se muestran completas incluso cuando el recorte
// sería pequeño, con el mismo fondo desenfocado que «El espíritu de la ciencia».
// Rutas locales exactas: una imagen de WordPress con el mismo nombre conserva
// el ajuste automático según sus propias dimensiones.
const WHOLE_SUMMA_IMAGES = new Set([
  '/images/Acceso-abierto-al-conocimiento.webp',
  '/images/La-ciencia-en-imágenes-y-relatos.webp',
  '/images/Psicologia-cognicion.webp',
])

/** "16/9" → 1.777…; undefined si el texto no es una proporción válida. */
export function parseRatio(ratio: string): number | undefined {
  const [w, h] = ratio.split('/').map((n) => Number(n.trim()))
  return w > 0 && h > 0 ? w / h : undefined
}

/**
 * true si llenar el marco (`object-fit: cover`) recortaría más de MAX_CROP de
 * la imagen, o si es una ilustración local que debe conservarse completa.
 * Sin la proporción de la imagen (ancho / alto), el resto mantiene el recorte.
 */
export function shouldShowWhole(imageRatio: number | undefined, frameRatio: string, src?: string): boolean {
  if (src && WHOLE_SUMMA_IMAGES.has(src)) return true
  const frame = parseRatio(frameRatio)
  if (!frame || !imageRatio || imageRatio < 0) return false
  const cropped = 1 - Math.min(imageRatio, frame) / Math.max(imageRatio, frame)
  return cropped > MAX_CROP
}

/**
 * Multiplica por k cada ancho de un atributo `sizes`:
 * "(min-width: 1024px) 280px, 100vw" → "(min-width: 1024px) calc(280px * 0.5), calc(100vw * 0.5)".
 * Admite una condición de medio simple por entrada, como las que usa el sitio.
 */
export function scaleSizes(sizes: string, k: number): string {
  return sizes
    .split(/,\s*(?![^()]*\))/)
    .map((part) => {
      const [, media = '', width] = part.trim().match(/^(\([^)]*\)\s+)?(.+)$/)!
      return `${media}calc(${width} * ${k.toFixed(2)})`
    })
    .join(', ')
}
