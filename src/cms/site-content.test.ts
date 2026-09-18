import { describe, expect, it } from 'vitest'
import { DEFAULT_SITE_CONTENT } from './site-content'

describe('DEFAULT_SITE_CONTENT.footer.legal', () => {
  // El pie es texto literal del PDF del cliente (docs/concepto-sitio-web-mandamientos.md,
  // seccion 2): sin "© anio". Antes se calculaba el anio con `new Date()` al evaluar el
  // modulo y en Cloudflare Workers (reloj congelado en 0) produccion sirvio "© 1970".
  it('declara la licencia CC BY-NC-ND 4.0 y no lleva un anio calculado', () => {
    const { legal } = DEFAULT_SITE_CONTENT.footer
    expect(legal).toContain('Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0)')
    expect(legal).not.toContain('1970')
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
