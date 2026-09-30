import { RESOURCE_CATEGORIES } from '../data/constants'
import type { SummaAreaItem } from '../cms/site-content'

const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function resourceCategoryOf(value: string | undefined) {
  return RESOURCE_CATEGORIES.find((category) =>
    category.slug === normalize(value ?? '') || category.id === value)
}

export function resourceAreaCategory(area: { slug?: string; id?: string; title?: string }) {
  return resourceCategoryOf(area.slug) ?? resourceCategoryOf(area.id) ?? resourceCategoryOf(area.title)
}

export function resourceCategoryBySlug(slug: string | undefined, areas: SummaAreaItem[] = []) {
  const category = RESOURCE_CATEGORIES.find((item) => item.slug === slug)
  if (!category) return undefined
  const settings = areas.find((area) => resourceAreaCategory(area)?.slug === slug)
  return {
    ...category,
    title: settings?.title || category.title,
    desc: settings?.desc ?? category.desc,
    image: settings?.image || category.image,
  }
}

export function withResourceCategory<T extends { category: string }>(entries: T[], areas: SummaAreaItem[] = []) {
  return entries.flatMap((entry) => {
    const category = resourceCategoryOf(entry.category)
    const cat = category && resourceCategoryBySlug(category.slug, areas)
    return cat ? [{ ...entry, cat }] : []
  })
}

export function resourceEntryImage(entry: { image?: string; imageRatio?: number; cat: { image: string } }) {
  return entry.image
    ? { image: entry.image, imageRatio: entry.imageRatio }
    : { image: entry.cat.image, imageRatio: undefined }
}
