import { SUMMA_CATEGORIES } from '../data/constants'

export type SummaCategory = (typeof SUMMA_CATEGORIES)[number]

function slugify(text: string): string {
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
