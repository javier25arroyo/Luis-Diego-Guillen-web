import { describe, it, expect } from 'vitest'
import { CSP_DIRECTIVES } from './middleware'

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

    // CMS headless (WordPress).
    expect(directives['connect-src']).toContain('https://cms.luisdiegoguillen.com')
  })
})
