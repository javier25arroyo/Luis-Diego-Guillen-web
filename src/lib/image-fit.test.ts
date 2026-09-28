import { describe, expect, it } from 'vitest'
import { parseRatio, shouldShowWhole } from './image-fit'

describe('parseRatio', () => {
  it('parses "w/h" frame ratios', () => {
    expect(parseRatio('16/9')).toBeCloseTo(16 / 9)
    expect(parseRatio(' 3 / 4 ')).toBeCloseTo(0.75)
  })

  it('rejects malformed ratios', () => {
    expect(parseRatio('')).toBeUndefined()
    expect(parseRatio('16')).toBeUndefined()
    expect(parseRatio('16/0')).toBeUndefined()
    expect(parseRatio('a/b')).toBeUndefined()
  })
})

describe('shouldShowWhole', () => {
  it('keeps cropping images close to the frame ratio', () => {
    expect(shouldShowWhole(16 / 9, '16/9')).toBe(false)
    expect(shouldShowWhole(16 / 9, '16/10')).toBe(false)
    // Foto horizontal de cámara o teléfono: pierde 25 % o menos.
    expect(shouldShowWhole(4 / 3, '16/9')).toBe(false)
    expect(shouldShowWhole(3 / 2, '16/10')).toBe(false)
    // Una 16:9 en el marco 4:3 de la categoría de Summa sigue recortada.
    expect(shouldShowWhole(16 / 9, '4/3')).toBe(false)
  })

  it('shows portrait and square images whole in landscape frames', () => {
    expect(shouldShowWhole(2 / 3, '16/9')).toBe(true)
    expect(shouldShowWhole(3 / 4, '16/10')).toBe(true)
    expect(shouldShowWhole(1, '16/9')).toBe(true)
  })

  it('shows very wide images whole too', () => {
    expect(shouldShowWhole(3, '16/10')).toBe(true)
  })

  it('crops when the image ratio is unknown', () => {
    expect(shouldShowWhole(undefined, '16/9')).toBe(false)
    expect(shouldShowWhole(0, '16/9')).toBe(false)
    expect(shouldShowWhole(Number.NaN, '16/9')).toBe(false)
    expect(shouldShowWhole(2 / 3, 'bad')).toBe(false)
  })
})
