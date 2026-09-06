import { describe, it, expect } from 'vitest'
import { personSchema } from './schema'

describe('personSchema', () => {
  it('generates rich Knowledge Graph attributes', () => {
    const result = personSchema(
      { origin: 'https://test.com' },
      { 
        name: 'Luis Diego',
        description: 'Test desc',
        jobTitle: 'Writer',
        sameAs: ['https://linkedin.com'],
        award: ['Premio'],
        knowsAbout: ['Ciencia']
      }
    )
    expect(result.jobTitle).toBe('Writer')
    expect(result.sameAs).toEqual(['https://linkedin.com'])
    expect(result.award).toEqual(['Premio'])
    expect(result.knowsAbout).toEqual(['Ciencia'])
  })
})
