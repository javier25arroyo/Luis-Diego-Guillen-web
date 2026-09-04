import { describe, expect, it } from 'vitest'
import { DEFAULT_SITE_CONTENT } from './site-content'

describe('DEFAULT_SITE_CONTENT.footer.legal', () => {
  // Regresion real: el aviso legal se construia con `new Date().getFullYear()`
  // directamente en el objeto de modulo. En Cloudflare Workers el reloj esta
  // congelado en 0 mientras se evalua el modulo, asi que produccion sirvio
  // "© 1970 ..." en el pie de todas las paginas. La correccion es un getter,
  // que se resuelve al leerlo (ya en tiempo de peticion).
  it('usa el anio actual, no el epoch', () => {
    const year = new Date().getFullYear()
    expect(DEFAULT_SITE_CONTENT.footer.legal).toContain(String(year))
    expect(DEFAULT_SITE_CONTENT.footer.legal).not.toContain('1970')
  })

  it('se reevalua en cada lectura en vez de quedar fijado al cargar el modulo', () => {
    const descriptor = Object.getOwnPropertyDescriptor(DEFAULT_SITE_CONTENT.footer, 'legal')
    expect(descriptor?.get).toBeTypeOf('function')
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
