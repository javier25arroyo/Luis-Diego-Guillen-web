import { describe, expect, it } from 'vitest'
import { groupReviews } from './reviews'
import type { Publication, Review } from '../cms/types'

const pub = (slug: string, title: string) => ({ slug, title, genre: 'Novela', cover: `/${slug}.webp` }) as Publication
const pubs = [
  pub('apostillas', 'Apostillas a La alquimia de la Bestia'),
  pub('el-nectar', 'El néctar de las tinieblas'),
  pub('la-alquimia', 'La alquimia de la Bestia'),
]
const review = (id: string, about: string, pubSlug?: string) => ({ id, about, pubSlug }) as Review
const ids = (reviews: Review[]) =>
  groupReviews(reviews, pubs).map((g) => [g.slug ?? g.title, g.reviews.map((r) => r.id)])

describe('groupReviews', () => {
  it('sin slug (o con uno que no existe), empareja por el título de la obra', () => {
    expect(
      ids([
        review('3', 'El néctar de las tinieblas'),
        review('2', ' «el nectar de las tinieblas» ', 'slug-mal-escrito'),
        review('1', 'El néctar de las tinieblas', 'el-nectar'),
      ]),
    ).toEqual([['el-nectar', ['3', '2', '1']]])
  })

  it('orden descendente estricto: un libro se repite antes que adelantar una reseña vieja', () => {
    expect(
      ids([review('4', 'La alquimia de la Bestia'), review('3', '', 'el-nectar'), review('2', '', 'la-alquimia')]),
    ).toEqual([
      ['la-alquimia', ['4']],
      ['el-nectar', ['3']],
      ['la-alquimia', ['2']],
    ])
  })

  it('una obra que no está en el sitio forma su propio grupo, en su lugar', () => {
    expect(ids([review('2', 'Otra obra'), review('1', '', 'el-nectar')])).toEqual([
      ['Otra obra', ['2']],
      ['el-nectar', ['1']],
    ])
  })
})
