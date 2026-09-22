import { describe, expect, it } from 'vitest'
import { DEFAULT_SITE_CONTENT } from './site-content'

describe('DEFAULT_SITE_CONTENT.footer.legal', () => {
  // El pie es texto literal del PDF del cliente (docs/concepto-sitio-web-mandamientos.md,
  // seccion 2): sin "© anio". Antes se calculaba el anio con `new Date()` al evaluar el
  // modulo y en Cloudflare Workers (reloj congelado en 0) produccion sirvio "© 1970".
  it('declara la licencia CC BY-NC-ND 4.0 con enlace y no lleva un anio calculado', () => {
    const { legal } = DEFAULT_SITE_CONTENT.footer
    expect(legal).toContain('href="https://creativecommons.org/licenses/by-nc-nd/4.0/deed.es"')
    expect(legal).toContain('CC BY-NC-ND 4.0')
    expect(legal).not.toContain('1970')
  })
})

describe('DEFAULT_SITE_CONTENT.legal', () => {
  // El cliente (rev. 19 sep 2026) pidio quitar "Integridad cientifica" de /politica:
  // ya esta detallada en el cuerpo de las politicas.
  it('no publica una seccion aparte de integridad cientifica', () => {
    expect(DEFAULT_SITE_CONTENT.legal).not.toHaveProperty('integrity')
    expect(DEFAULT_SITE_CONTENT.footer).not.toHaveProperty('integrity')
  })
})

describe('contenido de muestra retirado', () => {
  // Estaban publicados en produccion a nombre del autor: cifras de trayectoria
  // fabricadas y novedades ficticias. Deben quedar vacios hasta que el cliente
  // aporte datos reales.
  it('no publica cifras de trayectoria ni novedades inventadas', () => {
    expect(DEFAULT_SITE_CONTENT.author.stats).toHaveLength(0)
    expect(DEFAULT_SITE_CONTENT.home.news).toHaveLength(0)
  })
})
