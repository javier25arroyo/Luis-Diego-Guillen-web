import { describe, it, expect } from 'vitest'
import { summaCategoryBySlug, summaCategoryOf, summaEntryImage } from './summa'

describe('summaCategoryOf', () => {
  it('matches the category name regardless of case and accents, or its slug', () => {
    expect(summaCategoryOf('Psicología y cognición')?.slug).toBe('psicologia-y-cognicion')
    expect(summaCategoryOf('  PSICOLOGIA Y COGNICION ')?.slug).toBe('psicologia-y-cognicion')
    expect(summaCategoryOf('psicologia-y-cognicion')?.slug).toBe('psicologia-y-cognicion')
    expect(summaCategoryOf('Ciencia, cultura y sociedad')?.slug).toBe('ciencia-cultura-y-sociedad')
  })

  it('returns undefined for anything outside the 4 editorial categories', () => {
    expect(summaCategoryOf('Antropología')).toBeUndefined()
    expect(summaCategoryOf('')).toBeUndefined()
  })
})

describe('summaEntryImage', () => {
  const cat = summaCategoryBySlug('el-espiritu-de-la-ciencia')!

  it('prefers the entry own featured image and its ratio', () => {
    expect(summaEntryImage({ cat, image: 'https://cms.example.com/uploads/v.webp', imageRatio: 2 / 3 })).toEqual({
      image: 'https://cms.example.com/uploads/v.webp',
      imageRatio: 2 / 3,
    })
  })

  it('falls back to the category image without a ratio', () => {
    expect(summaEntryImage({ cat })).toEqual({ image: cat.image, imageRatio: undefined })
    // La proporción suelta de otra imagen no se arrastra a la de la categoría.
    expect(summaEntryImage({ cat, imageRatio: 2 / 3 }).imageRatio).toBeUndefined()
  })
})
