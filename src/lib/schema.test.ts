import { describe, it, expect } from 'vitest'
import { articleSchema, personSchema, reviewSchema } from './schema'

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

describe('reviewSchema', () => {
  it('vincula la reseña al Book reseñado y a quien la escribió', () => {
    const result = reviewSchema(
      { origin: 'https://test.com' },
      {
        bookTitle: 'La alquimia de la Bestia',
        bookPath: '/publicaciones/la-alquimia-de-la-bestia',
        reviewBody: 'Un relato insólito.',
        publication: 'La Nación',
        reviewerName: 'Rafael Ángel Herra',
        datePublished: '2016-05-01',
      },
    )
    expect(result['@type']).toBe('Review')
    expect(result.itemReviewed).toEqual({
      '@type': 'Book',
      name: 'La alquimia de la Bestia',
      url: 'https://test.com/publicaciones/la-alquimia-de-la-bestia',
    })
    expect(result.author).toEqual({ '@type': 'Person', name: 'Rafael Ángel Herra' })
    expect(result.publisher).toEqual({ '@type': 'Organization', name: 'La Nación' })
    expect(result.reviewBody).toBe('Un relato insólito.')
    expect(result.datePublished).toBe('2016-05-01')
  })

  it('usa la publicación como autor cuando no hay nombre de quien la escribió', () => {
    const result = reviewSchema(
      { origin: 'https://test.com' },
      {
        bookTitle: 'El néctar de las tinieblas',
        bookPath: '/publicaciones/el-nectar-de-las-tinieblas',
        reviewBody: 'Una prosa exigente.',
        publication: 'Áncora',
      },
    )
    expect(result.author).toEqual({ '@type': 'Organization', name: 'Áncora' })
    expect(result.datePublished).toBeUndefined()
  })
})

describe('articleSchema', () => {
  it('omite datePublished cuando la fecha está vacía', () => {
    const opts = { title: 'T', description: 'D', path: '/summa/x/y', authorName: 'Luis Diego Guillén' }
    expect(articleSchema({ origin: 'https://test.com' }, { ...opts, datePublished: '' }).datePublished).toBeUndefined()
    expect(articleSchema({ origin: 'https://test.com' }, { ...opts, datePublished: '2026-05-01' }).datePublished).toBe('2026-05-01')
  })
})
