import { describe, expect, it } from 'vitest'
import { latestNews } from './news'
import type { Article, Podcast, Publication } from '../cms/types'

const article = (slug: string, date: string) => ({ slug, date, title: `A ${slug}` }) as Article
const podcast = (slug: string, date: string) => ({ slug, date, title: `P ${slug}` }) as Podcast
const book = (slug: string, year: string) => ({ slug, year, title: `L ${slug}` }) as Publication

describe('latestNews', () => {
  it('ordena lo fechado de todos los tipos, formatea la fecha y enlaza cada ítem', () => {
    const news = latestNews({
      articles: [article('viejo', '2026-04-28'), article('nuevo', '2026-06-08')],
      podcasts: [podcast('medio', '2026-05-24')],
      multimedia: [],
      publications: [book('obra', '2024')],
    })

    expect(news.map((n) => n.href)).toEqual([
      '/articulos/nuevo',
      '/podcasts/medio',
      '/articulos/viejo',
      '/publicaciones/obra',
    ])
    expect(news[0]).toMatchObject({ date: '8 jun 2026', text: 'Artículo: A nuevo' })
    expect(news[3]).toMatchObject({ date: '2024', text: 'Publicación: L obra' })
  })

  it('respeta el límite y deja fuera las publicaciones si lo fechado lo llena', () => {
    const news = latestNews(
      {
        articles: [article('a', '2026-01-01'), article('b', '2026-01-02')],
        podcasts: [],
        multimedia: [],
        publications: [book('obra', '2024')],
      },
      2,
    )
    expect(news.map((n) => n.href)).toEqual(['/articulos/b', '/articulos/a'])
  })

  it('devuelve una lista vacía si no hay contenido', () => {
    expect(latestNews({ articles: [], podcasts: [], multimedia: [], publications: [] })).toEqual([])
  })
})
