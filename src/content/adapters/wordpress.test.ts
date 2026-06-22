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
      { headers: { Accept: 'application/json' } },
    )
    expect(articles).toHaveLength(1)
    expect(articles[0]?.slug).toBe('el-cerebro-que-se-cuenta-historias')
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

    const adapter = new WordPressAdapter('https://cms.example.com/wp-json/wp/v2')

    await expect(adapter.getArticles()).resolves.toEqual([])
  })
})
