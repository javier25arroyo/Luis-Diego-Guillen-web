import { afterEach, describe, expect, it, vi } from 'vitest'
import { WordPressAdapter } from './wordpress'

describe('WordPressAdapter', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('fetches articles from the configured WordPress REST endpoint', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: 101,
          slug: 'el-cerebro-que-se-cuenta-historias',
          date: '2026-06-08T10:00:00',
          title: { rendered: 'El cerebro que se cuenta historias' },
          excerpt: { rendered: '<p>Resumen</p>' },
          acf: {
            category: 'Psicologia y cognicion',
            read_time: '9 min',
            reads: 1284,
            tags: ['cognicion'],
          },
        },
      ],
    } as Response)

    const adapter = new WordPressAdapter('https://cms.example.com/wp-json/wp/v2')
    const articles = await adapter.getArticles()

    expect(fetchMock).toHaveBeenCalledWith(
      'https://cms.example.com/wp-json/wp/v2/articulo?_embed=1&per_page=100',
      { headers: { Accept: 'application/json' }, signal: expect.any(AbortSignal) },
    )
    expect(articles).toHaveLength(1)
    expect(articles[0]?.slug).toBe('el-cerebro-que-se-cuenta-historias')
  })

  it('fetches site content from the configured WordPress pages endpoint', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: 1,
          slug: 'ajustes-del-sitio',
          date: '2026-07-01T00:00:00',
          acf: {
            site_name: 'Sitio administrable',
            roles: 'Autor de prueba',
            tagline: 'Una etiqueta editable',
            email: 'editor@example.com',
            license: 'Licencia de prueba',
            nav_items: [{ id: 'inicio', label: 'Inicio', to: '/' }],
            home_hero_eyebrow: 'Encabezado',
            home_hero_title: 'Linea 1\nLinea 2',
            home_hero_lead: 'Lead editable',
            home_featured_title: 'Destacado',
            home_featured_slug: 'destacado',
            home_image_label: 'Imagen',
            home_news: [{ id: 'n1', date: '1 jul 2026', text: 'Nueva noticia' }],
            home_stats: [{ value: '1', label: 'Dato' }],
            author_eyebrow: 'Autor',
            author_name: 'Nombre editable',
            author_intro: ['P1', 'P2'],
            author_stats: [{ value: '2', label: 'Stats' }],
            author_signature: 'Firma',
            author_portrait_label: 'Retrato',
            author_articles_cta: 'Articulos',
            author_publications_cta: 'Publicaciones',
            summa_eyebrow: 'Summa',
            summa_title: 'Summa editable',
            summa_intro: 'Intro editable',
            summa_areas: [{ id: 's1', title: 'Area', desc: 'Desc' }],
            summa_resources_title: 'Recursos',
            footer_eyebrow: 'Pie',
            footer_summary: 'Resumen',
            footer_features: [{ label: 'Obra', to: '/publicaciones', icon: 'book' }],
            footer_columns: [{ title: 'Explorar', links: [{ label: 'Articulos', to: '/articulos' }] }],
            footer_subscribe_label: 'Suscribirse',
            footer_email_label: 'Correo',
            footer_legal: 'Legal',
            footer_integrity: 'Integridad',
            contact_eyebrow: 'Contacto',
            contact_title: 'Hablemos',
            contact_intro: 'Intro contacto',
            contact_policy: 'Política',
            policy_license: '<p>Licencia editable</p>',
            policy_integrity: '<p>Integridad editable</p>',
            policy_participation: '<h3>Participación editable</h3><p>Texto</p>',
            policy_privacy: '<h3>Privacidad editable</h3><p>Texto</p>',
          },
        },
      ],
    } as Response)

    const adapter = new WordPressAdapter('https://cms.example.com/wp-json/wp/v2')
    const site = await adapter.getSiteContent()

    expect(fetchMock).toHaveBeenCalledWith(
      'https://cms.example.com/wp-json/wp/v2/pages?_embed=1&slug=ajustes-del-sitio&per_page=1',
      { headers: { Accept: 'application/json' }, signal: expect.any(AbortSignal) },
    )
    expect(site.siteName).toBe('Sitio administrable')
    expect(site.home.news[0]?.text).toBe('Nueva noticia')
    expect(site.footer.columns[0]?.links[0]?.label).toBe('Articulos')
    expect(site.legal.license).toBe('<p>Licencia editable</p>')
    expect(site.legal.integrity).toBe('<p>Integridad editable</p>')
    expect(site.legal.participation).toBe('<h3>Participación editable</h3><p>Texto</p>')
    expect(site.legal.privacy).toBe('<h3>Privacidad editable</h3><p>Texto</p>')
  })

  it('returns null when a detail endpoint returns an empty collection', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [],
    } as Response)

    const adapter = new WordPressAdapter('https://cms.example.com/wp-json/wp/v2')

    await expect(adapter.getArticle('missing')).resolves.toBeNull()
  })

  it('returns an empty list when WordPress is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'))
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const adapter = new WordPressAdapter('https://cms.example.com/wp-json/wp/v2')

    await expect(adapter.getArticles()).resolves.toEqual([])
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('articulo'), expect.any(Error))
  })

  it('fetches Summa entries from the configured WordPress REST endpoint', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: 201,
          slug: 'el-espiritu-de-la-ciencia',
          date: '2026-05-01T10:00:00',
          title: { rendered: 'El espíritu de la ciencia' },
          excerpt: { rendered: '<p>Resumen</p>' },
          acf: {
            category: 'Filosofía de la ciencia',
            read_time: '6 min',
            reads: 420,
            tags: ['epistemologia'],
          },
        },
      ],
    } as Response)

    const adapter = new WordPressAdapter('https://cms.example.com/wp-json/wp/v2')
    const entries = await adapter.getSummaEntries()

    expect(fetchMock).toHaveBeenCalledWith(
      'https://cms.example.com/wp-json/wp/v2/summa?_embed=1&per_page=100',
      { headers: { Accept: 'application/json' }, signal: expect.any(AbortSignal) },
    )
    expect(entries).toHaveLength(1)
    expect(entries[0]?.slug).toBe('el-espiritu-de-la-ciencia')
  })

  it('returns null when a Summa entry slug does not exist', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [],
    } as Response)

    const adapter = new WordPressAdapter('https://cms.example.com/wp-json/wp/v2')

    await expect(adapter.getSummaEntry('missing')).resolves.toBeNull()
  })
})
