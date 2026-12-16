import { describe, it, expect, vi } from 'vitest'
import { CACHE_CONTROL, CSP_DIRECTIVES, forBrowser, isFresh, legacyArticleRedirect } from './middleware'

vi.mock('./cms', () => ({
  repository: {
    getArticle: async (slug: string) => (slug === 'la-angustia-de-la-lucidez' ? { slug } : null),
  },
}))

describe('CSP_DIRECTIVES', () => {
  it('permite las integraciones reales del sitio (Turnstile, beacon de Cloudflare, CMS)', () => {
    const directives = Object.fromEntries(
      CSP_DIRECTIVES.split('; ').map((directive) => {
        const [name, ...values] = directive.split(' ')
        return [name, values]
      }),
    )

    // Turnstile: script + iframe + worker (blob:) para su challenge.
    expect(directives['script-src']).toContain('https://challenges.cloudflare.com')
    expect(directives['worker-src']).toContain('blob:')

    // Beacon de Cloudflare: script servido desde static.*, pero reporta a
    // cloudflareinsights.com (sin "static.") — connect-src necesita el host
    // de reporte, no el de script.
    expect(directives['script-src']).toContain('https://static.cloudflareinsights.com')
    expect(directives['connect-src']).toContain('https://cloudflareinsights.com')

    // Reproductor de Facebook en multimedia (src/lib/player.ts).
    expect(directives['frame-src']).toContain('https://www.facebook.com')

    // CMS headless (WordPress).
    expect(directives['connect-src']).toContain('https://cms.luisdiegoguillen.com')
  })
})

describe('legacyArticleRedirect', () => {
  const site = 'https://www.luisdiegoguillen.com'

  it('manda la URL vieja de la raíz al artículo republicado con el mismo slug', async () => {
    const res = await legacyArticleRedirect(`${site}/la-angustia-de-la-lucidez/`)
    expect(res?.status).toBe(301)
    expect(res?.headers.get('location')).toBe(`${site}/articulos/la-angustia-de-la-lucidez`)
  })

  it('deja el 404 si no hay artículo con ese slug o la ruta no es de la raíz', async () => {
    expect(await legacyArticleRedirect(`${site}/no-existe/`)).toBeNull()
    expect(await legacyArticleRedirect(`${site}/summa/la-angustia-de-la-lucidez`)).toBeNull()
  })
})

describe('forBrowser', () => {
  const edge = CACHE_CONTROL
  const res = (contentType: string, cacheControl = edge) =>
    new Response('x', { headers: { 'content-type': contentType, 'cache-control': cacheControl } })

  it('el HTML con la caché de borde sale al navegador con no-cache', () => {
    expect(forBrowser(res('text/html; charset=utf-8')).headers.get('cache-control')).toBe('no-cache')
  })

  it('no toca /wp-json, RSS ni un cache-control propio de la página', () => {
    expect(forBrowser(res('application/json')).headers.get('cache-control')).toBe(edge)
    expect(forBrowser(res('application/xml')).headers.get('cache-control')).toBe(edge)
    expect(forBrowser(res('text/html', 'no-store')).headers.get('cache-control')).toBe('no-store')
  })
})

describe('isFresh', () => {
  const stored = (renderedAt?: number) =>
    new Response('x', { headers: renderedAt === undefined ? {} : { 'x-rendered-at': String(renderedAt) } })

  it('una copia de menos de 5 min se sirve sin renovar; pasado ese tiempo, se renueva', () => {
    const now = 1_000_000_000
    expect(isFresh(stored(now - 299_000), now)).toBe(true)
    expect(isFresh(stored(now - 300_000), now)).toBe(false)
  })

  it('una copia sin marca (guardada antes de este cambio) cuenta como vieja', () => {
    expect(isFresh(stored())).toBe(false)
  })
})
