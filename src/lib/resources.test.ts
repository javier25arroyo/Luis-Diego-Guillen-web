import { describe, expect, it } from 'vitest'
import { RESOURCE_CATEGORIES } from '../data/constants'
import { resourceAreaCategory, resourceCategoryBySlug, resourceCategoryOf, resourceEntryImage, withResourceCategory } from './resources'

describe('resource navigation', () => {
  it('resolves all four areas by stable slug, legacy id, or original title', () => {
    for (const category of RESOURCE_CATEGORIES) {
      expect(resourceCategoryOf(category.slug)).toEqual(category)
      expect(resourceAreaCategory({ id: category.id })).toEqual(category)
      expect(resourceCategoryOf(category.title.toUpperCase())).toEqual(category)
    }
    expect(resourceCategoryBySlug('unknown')).toBeUndefined()
    expect(resourceCategoryOf('El espíritu de la ciencia')).toBeUndefined()
  })

  it('keeps URLs and images when the client renames or reorders cards', () => {
    const category = RESOURCE_CATEGORIES[0]
    const areas = [{ id: 'summa-3', slug: category.slug, title: 'Mis libros recomendados', desc: 'Texto del cliente' }]
    expect(resourceCategoryBySlug(category.slug, areas)).toMatchObject({
      slug: category.slug, title: 'Mis libros recomendados', desc: 'Texto del cliente', image: category.image,
    })
    expect(resourceAreaCategory(areas[0])?.slug).toBe(category.slug)
  })

  it('groups only resource entries and preserves the uploaded image dimensions', () => {
    const entries = withResourceCategory([
      { category: 'biblioteca-de-la-ciencia', title: 'Libro' },
      { category: 'Acceso abierto al conocimiento', title: 'Biblioteca digital' },
      { category: 'Psicología y cognición', title: 'Entrada de otra sección' },
    ])
    expect(entries.map((entry) => entry.title)).toEqual(['Libro', 'Biblioteca digital'])
    expect(resourceEntryImage({ ...entries[0], imageRatio: 2 })).toEqual({ image: RESOURCE_CATEGORIES[0].image, imageRatio: undefined })
    expect(resourceEntryImage({ ...entries[0], image: 'https://cms.example.com/book.webp', imageRatio: 0.7 }))
      .toEqual({ image: 'https://cms.example.com/book.webp', imageRatio: 0.7 })
  })
})
