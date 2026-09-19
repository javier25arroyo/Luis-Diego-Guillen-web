import { describe, it, expect } from 'vitest'
import { summaCategoryOf } from './summa'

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
