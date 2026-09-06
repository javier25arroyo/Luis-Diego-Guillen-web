import { describe, it, expect } from 'vitest'
import { SITE } from './constants'

describe('SITE constants', () => {
  it('contains entity SEO properties', () => {
    expect(SITE.sameAs).toBeDefined()
    expect(Array.isArray(SITE.award)).toBe(true)
    expect(Array.isArray(SITE.knowsAbout)).toBe(true)
  })
})
