import { describe, it, expect } from 'vitest'
import { articleSchema, bookSchema, isoDuration, personId, personSchema, profilePageSchema, reviewSchema, videoSchema, youtubeId } from './schema'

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

describe('profilePageSchema', () => {
  it('apunta al mismo nodo Person que declara el sitio', () => {
    const ctx = { origin: 'https://test.com' }
    const person = personSchema(ctx, { name: 'Luis Diego', description: 'D', birthPlace: 'San José, Costa Rica' })
    const page = profilePageSchema(ctx, 'Luis Diego')
    expect(page.mainEntity['@id']).toBe(person['@id'])
    expect(page.mainEntity['@id']).toBe(personId(ctx.origin))
    expect(page.url).toBe(person.mainEntityOfPage)
    expect(person.birthPlace).toEqual({ '@type': 'Place', name: 'San José, Costa Rica' })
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

describe('bookSchema', () => {
  const base = {
    title: 'La alquimia de la Bestia',
    description: 'Novela',
    path: '/publicaciones/la-alquimia-de-la-bestia',
    authorName: 'Luis Diego Guillén',
    publisher: 'Uruk Editores',
  }

  it('declara año, páginas, ISBN y premios cuando existen', () => {
    const result = bookSchema(
      { origin: 'https://test.com' },
      { ...base, year: '2016', pages: 512, isbn: '978-9930-526-22-4', awards: ['Premio Aquileo J. Echeverría 2016'] },
    )
    expect(result.datePublished).toBe('2016')
    expect(result.numberOfPages).toBe(512)
    expect(result.isbn).toBe('978-9930-526-22-4')
    expect(result.award).toEqual(['Premio Aquileo J. Echeverría 2016'])
    expect(result.publisher).toEqual({ '@type': 'Organization', name: 'Uruk Editores' })
  })

  it('omite los datos que el cliente aún no aportó', () => {
    const result = bookSchema({ origin: 'https://test.com' }, { ...base, year: '', pages: 0, awards: [] })
    expect(result).not.toHaveProperty('datePublished')
    expect(result).not.toHaveProperty('numberOfPages')
    expect(result).not.toHaveProperty('isbn')
    expect(result).not.toHaveProperty('award')
  })
})

describe('video', () => {
  it('convierte la duración visible a ISO 8601', () => {
    expect(isoDuration('5:16')).toBe('PT5M16S')
    expect(isoDuration('1:02:03')).toBe('PT1H2M3S')
    expect(isoDuration('5:00')).toBe('PT5M')
    expect(isoDuration('5 min')).toBeUndefined()
  })

  it('encuentra el video de YouTube incrustado por WordPress, no un enlace', () => {
    const embed = '<figure><iframe title="x" src="https://www.youtube.com/embed/dQw4w9WgXcQ?feature=oembed"></iframe></figure>'
    expect(youtubeId(embed)).toBe('dQw4w9WgXcQ')
    expect(youtubeId('<a href="https://www.youtube.com/watch?v=dQw4w9WgXcQ">video</a>')).toBeUndefined()
    expect(youtubeId(undefined)).toBeUndefined()
  })

  it('arma el VideoObject con la miniatura de YouTube si no hay imagen destacada', () => {
    const result = videoSchema(
      { origin: 'https://test.com' },
      {
        title: 'Charla',
        description: 'Entrevista',
        path: '/multimedia/charla',
        datePublished: '2024-06-23',
        authorName: 'Luis Diego Guillén',
        youtubeId: 'dQw4w9WgXcQ',
        duration: '5:16',
      },
    )
    expect(result.thumbnailUrl).toBe('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg')
    expect(result.embedUrl).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ')
    expect(result.duration).toBe('PT5M16S')
  })
})
