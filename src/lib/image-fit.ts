// Cuánto de una imagen se puede perder al recortarla para llenar su marco
// antes de pasar a mostrarla completa sobre un fondo desenfocado de sí misma
// (el tratamiento de la imagen del chimpancé en Summa). Con 0.3, una foto 4:3
// o 3:2 en un marco 16:9 se sigue recortando (pierde 25 % o menos); una
// vertical o cuadrada, que perdería 44 % o más, se muestra completa.
export const MAX_CROP = 0.3

/** "16/9" → 1.777…; undefined si el texto no es una proporción válida. */
export function parseRatio(ratio: string): number | undefined {
  const [w, h] = ratio.split('/').map((n) => Number(n.trim()))
  return w > 0 && h > 0 ? w / h : undefined
}

/**
 * true si llenar el marco (`object-fit: cover`) recortaría más de MAX_CROP de
 * la imagen. Sin la proporción de la imagen (ancho / alto) no se puede saber y
 * se mantiene el recorte de siempre.
 */
export function shouldShowWhole(imageRatio: number | undefined, frameRatio: string): boolean {
  const frame = parseRatio(frameRatio)
  if (!frame || !imageRatio || imageRatio < 0) return false
  const cropped = 1 - Math.min(imageRatio, frame) / Math.max(imageRatio, frame)
  return cropped > MAX_CROP
}
