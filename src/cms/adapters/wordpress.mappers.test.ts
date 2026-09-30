import { describe, expect, it } from 'vitest'
import type {
  WordPressArticleAcf,
  WordPressMediaAcf,
  WordPressPost,
  WordPressPublicationAcf,
  WordPressReviewAcf,
} from './wordpress.types'
import {
  mapWordPressArticle,
  mapWordPressMediaItem,
  mapWordPressPublication,
  mapWordPressReview,
  mapWordPressSiteContent,
} from './wordpress.mappers'
import { DEFAULT_SITE_CONTENT } from '../site-content'
import type { WordPressSiteContentAcf } from './wordpress.types'

const settingsPost = (acf: WordPressSiteContentAcf): WordPressPost<WordPressSiteContentAcf> => ({
  id: 1,
  slug: 'ajustes-del-sitio',
  date: '2026-07-01T00:00:00',
  acf,
})

describe('WordPress mappers', () => {
  it('recovers local resource illustrations when WordPress has only titles and descriptions', () => {
    const areas = [...DEFAULT_SITE_CONTENT.summa.areas].reverse()
    const site = mapWordPressSiteContent(settingsPost({
      summa_areas: areas.map(({ title, desc }) => ({ title, desc, image: ' ' })),
    }))

    expect(site.summa.areas.map(({ image }) => image)).toEqual(areas.map(({ image }) => image))
    expect(site.summa.areas.map(({ title }) => title)).toEqual(areas.map(({ title }) => title))
  })

  it('preserves a WordPress resource image and does not assign unrelated illustrations to new resources', () => {
    const site = mapWordPressSiteContent(settingsPost({
      summa_areas: [
        { title: 'Recurso nuevo', desc: 'Descripción nueva' },
        { title: 'Biblioteca de la ciencia', image: ' https://cms.example.com/custom.webp ' },
        { title: ' LA CIENCIA EN IMA\u0301GENES Y RELATOS ', desc: 'Descripción editada' },
      ],
    }))

    expect(site.summa.areas[0].image).toBeUndefined()
    expect(site.summa.areas[1].image).toBe('https://cms.example.com/custom.webp')
    expect(site.summa.areas[2].image).toBe('/images/La-ciencia-en-imágenes-y-relatos.webp')
    expect(site.summa.areas[2].desc).toBe('Descripción editada')
  })

  it('maps an article REST response to the local Article model', () => {
    const post: WordPressPost<WordPressArticleAcf> = {
      id: 101,
      slug: 'el-cerebro-que-se-cuenta-historias',
      date: '2026-06-08T10:00:00',
      title: { rendered: 'El cerebro que se cuenta historias' },
      excerpt: { rendered: '<p>Por que la mente humana construye narrativas.</p>' },
      content: { rendered: '<p>Contenido del articulo</p>' },
      acf: {
        category: 'Psicologia y cognicion',
        read_time: '9 min',
        reads: '1284',
        tags: ['cognicion', 'narrativa', 'sesgos'],
      },
    }

    expect(mapWordPressArticle(post)).toEqual({
      id: '101',
      slug: 'el-cerebro-que-se-cuenta-historias',
      category: 'Psicologia y cognicion',
      title: 'El cerebro que se cuenta historias',
      date: '2026-06-08',
      readTime: '9 min',
      reads: 1284,
      excerpt: 'Por que la mente humana construye narrativas.',
      tags: ['cognicion', 'narrativa', 'sesgos'],
      body: '<p>Contenido del articulo</p>',
    })
  })

  it('reads the featured image ratio from the original media size', () => {
    const base: WordPressPost<WordPressArticleAcf> = { id: 102, slug: 'vertical', date: '2026-06-08T10:00:00' }
    const withMedia = (media_details: object) => ({
      ...base,
      _embedded: { 'wp:featuredmedia': [{ source_url: 'https://cms.example.com/uploads/v.webp', media_details }] },
    })

    // Vertical 2:3 (como la del chimpancé antes de componerla).
    expect(mapWordPressArticle(withMedia({ width: 1200, height: 1800 })).imageRatio).toBeCloseTo(2 / 3)
    // Sin medidas (p. ej. un SVG) o sin imagen: sin proporción, se recorta como antes.
    expect(mapWordPressArticle(withMedia({})).imageRatio).toBeUndefined()
    expect(mapWordPressArticle(withMedia({ width: 0, height: 0 })).imageRatio).toBeUndefined()
    expect(mapWordPressArticle(base).imageRatio).toBeUndefined()
  })

  it('reads the cover ratio of a publication', () => {
    // Portada apaisada 3:2 (como la de «Gérmenes al ajillo»): se muestra completa.
    const post: WordPressPost<WordPressPublicationAcf> = {
      id: 76,
      slug: 'germenes-al-ajillo',
      date: '2026-09-20T10:00:00',
      _embedded: {
        'wp:featuredmedia': [
          { source_url: 'https://cms.example.com/uploads/g.jpg', media_details: { width: 1536, height: 1024 } },
        ],
      },
    }
    expect(mapWordPressPublication(post).coverRatio).toBeCloseTo(1.5)
  })

  it('maps a publication REST response to the local Publication model', () => {
    const post: WordPressPost<WordPressPublicationAcf> = {
      id: 201,
      slug: 'el-espiritu-de-la-ciencia',
      date: '2024-01-01T00:00:00',
      title: { rendered: 'El espiritu de la ciencia' },
      acf: {
        cat: 'divulgacion',
        genre: 'Divulgacion cientifica',
        year: 2024,
        pages: '312',
        publisher: 'Editorial Summa',
        awards: '',
        backcover: 'Un recorrido por la ciencia como forma de conocimiento.',
        review: 'Una defensa lucida de la razon.',
        buy_url: ' https://tienda.example/el-espiritu-de-la-ciencia ',
      },
    }

    expect(mapWordPressPublication(post)).toEqual({
      id: '201',
      slug: 'el-espiritu-de-la-ciencia',
      cat: 'divulgacion',
      title: 'El espiritu de la ciencia',
      genre: 'Divulgacion cientifica',
      year: '2024',
      pages: 312,
      publisher: 'Editorial Summa',
      awards: undefined,
      backcover: 'Un recorrido por la ciencia como forma de conocimiento.',
      review: 'Una defensa lucida de la razon.',
      buyUrl: 'https://tienda.example/el-espiritu-de-la-ciencia',
    })
  })

  it('usa la imagen destacada de WordPress como portada de la publicación', () => {
    const base: WordPressPost<WordPressPublicationAcf> = {
      id: 202,
      slug: 'la-alquimia-de-la-bestia',
      date: '2017-01-01T00:00:00',
      title: { rendered: 'La alquimia de la Bestia' },
      acf: { cat: 'novelas' },
    }

    // Sin imagen destacada: sin portada (el frontend muestra el marcador).
    expect(mapWordPressPublication(base).cover).toBeUndefined()

    // Con tamaño intermedio: se prefiere medium_large (más liviano que el original).
    expect(
      mapWordPressPublication({
        ...base,
        _embedded: {
          'wp:featuredmedia': [
            {
              source_url: 'https://cms.example.com/uploads/portada.webp',
              media_details: { sizes: { medium_large: { source_url: 'https://cms.example.com/uploads/portada-768.webp' } } },
            },
          ],
        },
      }).cover,
    ).toBe('https://cms.example.com/uploads/portada-768.webp')

    // Imagen pequeña sin tamaños derivados: se usa el original.
    expect(
      mapWordPressPublication({
        ...base,
        _embedded: { 'wp:featuredmedia': [{ source_url: 'https://cms.example.com/uploads/portada.webp' }] },
      }).cover,
    ).toBe('https://cms.example.com/uploads/portada.webp')
  })

  it('maps podcast and multimedia REST responses to the local media model', () => {
    const post: WordPressPost<WordPressMediaAcf> = {
      id: 301,
      slug: 'que-hace-que-algo-sea-ciencia',
      date: '2026-05-24T08:00:00',
      title: { rendered: 'Que hace que algo sea ciencia' },
      excerpt: { rendered: '<p>Conversacion sobre demarcacion.</p>' },
      acf: {
        category: 'El espiritu de la ciencia',
        duration: '42 min',
        plays: '3120',
      },
    }

    expect(mapWordPressMediaItem(post)).toEqual({
      id: '301',
      slug: 'que-hace-que-algo-sea-ciencia',
      category: 'El espiritu de la ciencia',
      title: 'Que hace que algo sea ciencia',
      date: '2026-05-24',
      duration: '42 min',
      plays: 3120,
      excerpt: 'Conversacion sobre demarcacion.',
      body: undefined,
    })
  })

  it('el retrato del autor sale de WordPress y, sin valor, del código', () => {
    const url = 'https://cms.example.com/uploads/retrato.webp'
    expect(mapWordPressSiteContent(settingsPost({ author_portrait: ` ${url} ` })).author.portrait).toBe(url)
    expect(mapWordPressSiteContent(settingsPost({ author_portrait: '' })).author.portrait).toBe(
      DEFAULT_SITE_CONTENT.author.portrait,
    )
  })

  it('las redes del pie: WordPress manda, vaciar una la oculta y sin dato usa el código', () => {
    const url = (site: ReturnType<typeof mapWordPressSiteContent>, id: string) =>
      site.social.find((s) => s.id === id)?.url
    const fromCode = (id: string) => DEFAULT_SITE_CONTENT.social.find((s) => s.id === id)?.url

    const site = mapWordPressSiteContent(
      settingsPost({ social_x: ' https://x.com/otra_cuenta ', social_facebook: '', social_spotify: 'https://open.spotify.com/show/abc' }),
    )
    expect(url(site, 'x')).toBe('https://x.com/otra_cuenta') // cambiada en WP
    expect(url(site, 'facebook')).toBe('') // vaciada: se oculta, no vuelve la del código
    expect(url(site, 'spotify')).toBe('https://open.spotify.com/show/abc') // antes vacía en el código
    expect(url(site, 'instagram')).toBe(fromCode('instagram')) // sin dato: la del código
    expect(site.social.map((s) => s.id)).toEqual(DEFAULT_SITE_CONTENT.social.map((s) => s.id))
  })

  it('maps a review REST response to the local Review model', () => {
    const post: WordPressPost<WordPressReviewAcf> = {
      id: 401,
      slug: 'una-defensa-lucida',
      date: '2026-05-01T08:00:00',
      title: { rendered: 'Una defensa lucida de la razon' },
      acf: {
        source: 'Revista de Cultura Cientifica',
        date_label: 'mayo 2026',
        about: 'El espiritu de la ciencia',
        url: 'https://example.com/resena',
      },
    }

    expect(mapWordPressReview(post)).toEqual({
      id: '401',
      title: 'Una defensa lucida de la razon',
      source: 'Revista de Cultura Cientifica',
      date: 'mayo 2026',
      about: 'El espiritu de la ciencia',
      url: 'https://example.com/resena',
    })
  })
})
