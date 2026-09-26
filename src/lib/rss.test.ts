import { describe, it, expect } from 'vitest'
import { buildRss } from './rss'

describe('buildRss', () => {
  it('ordena de lo más reciente a lo más antiguo y escapa el texto', () => {
    const xml = buildRss({ origin: 'https://test.com', title: 'Sitio', description: 'Lema' }, [
      { title: 'Viejo', path: '/articulos/viejo', date: '2026-01-01', description: 'a' },
      { title: 'Ciencia & <mito>', path: '/articulos/nuevo', date: '2026-09-01', description: '«cita» "x"' },
      { title: 'Sin fecha', path: '/podcasts/x', date: '', description: 'b' },
    ])
    expect(xml.indexOf('Ciencia &amp; &lt;mito&gt;')).toBeLessThan(xml.indexOf('Viejo'))
    expect(xml.indexOf('Viejo')).toBeLessThan(xml.indexOf('Sin fecha'))
    expect(xml).toContain('&quot;x&quot;')
    expect(xml).toContain('<link>https://test.com/articulos/nuevo</link>')
    expect(xml.match(/<pubDate>/g)).toHaveLength(2)
  })
})
