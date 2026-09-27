import { describe, it, expect, vi } from 'vitest'
import { CSP_DIRECTIVES, legacyArticleRedirect } from './middleware'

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
