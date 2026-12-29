import { afterEach, expect, it, vi } from 'vitest'
import { initSubscribeForms } from './contact-form.client'

afterEach(() => vi.unstubAllGlobals())

// La portada y /suscribase inicializan los formularios en cada
// astro:page-load. Con dos manejadores, un clic envía dos veces el mismo token
// de Turnstile y el servidor lo rechaza.
it('no registra dos veces el envío del mismo formulario', () => {
  const form = { addEventListener: vi.fn(), querySelector: () => null }
  const root = { querySelector: (selector: string) => (selector === '[data-form]' ? form : {}) }
  vi.stubGlobal('document', {
    querySelectorAll: (selector: string) => (selector === '[data-subscribe-form]' ? [root] : []),
  })

  initSubscribeForms()
  initSubscribeForms()

  expect(form.addEventListener).toHaveBeenCalledTimes(1)
})
