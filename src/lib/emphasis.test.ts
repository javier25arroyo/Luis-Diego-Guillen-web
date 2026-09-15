import { describe, it, expect } from 'vitest'
import { emphasize, plain } from './emphasis'

describe('emphasize', () => {
  it('convierte los marcadores en <em> con la clase de acento', () => {
    expect(emphasize('Pensar _la ciencia_')).toBe('Pensar <em class="accent-em">la ciencia</em>')
  })

  it('deja intacto el texto sin marcadores', () => {
    expect(emphasize('Sin énfasis')).toBe('Sin énfasis')
  })
})

describe('plain', () => {
  it('quita los marcadores sin dejar HTML, para destinos de texto plano', () => {
    expect(plain('una idea madre: _comprender la ciencia_.')).toBe(
      'una idea madre: comprender la ciencia.',
    )
  })

  it('no deja guiones bajos sueltos en el texto resultante', () => {
    // El defecto original: la meta description de /autor mostraba `_texto_` crudo.
    expect(plain('Psicología, divulgación y _pensamiento crítico_ para leer el mundo.')).not.toContain('_')
  })

  it('deja intacto el texto sin marcadores', () => {
    expect(plain('Sin énfasis')).toBe('Sin énfasis')
  })
})
