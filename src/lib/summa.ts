import { SUMMA_CATEGORIES } from '../data/constants'

export type SummaCategory = (typeof SUMMA_CATEGORIES)[number]

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * Categoría editorial de una entrada a partir de su campo `category`. Compara
 * por slug para tolerar mayúsculas, tildes y que se escriba el nombre o el
 * slug ("Psicología y cognición" o "psicologia-y-cognicion"). Una categoría
 * que no es ninguna de las 4 devuelve undefined: la entrada no se lista.
 */
export function summaCategoryOf(category: string): SummaCategory | undefined {
  return summaCategoryBySlug(slugify(category))
}

export function summaCategoryBySlug(slug: string | undefined): SummaCategory | undefined {
  return SUMMA_CATEGORIES.find((c) => c.slug === slug)
}

/** Entradas con su categoría resuelta en `cat`; descarta las que no tienen una. */
export function withSummaCategory<T extends { category: string }>(entries: T[]) {
  return entries.flatMap((entry) => {
    const cat = summaCategoryOf(entry.category)
    return cat ? [{ ...entry, cat }] : []
  })
}

/**
 * Imagen de una entrada: la propia (destacada de WordPress) o, si no trae,
 * la de su categoría. La proporción solo se conoce de la propia; la de la
 * categoría es local y ContentImage la lee de sus metadatos.
 */
export function summaEntryImage(entry: { image?: string; imageRatio?: number; cat: SummaCategory }) {
  return entry.image
    ? { image: entry.image, imageRatio: entry.imageRatio }
    : { image: entry.cat.image, imageRatio: undefined }
}
