import { describe, expect, it } from 'vitest'
import { parseRatio, scaleSizes, shouldShowWhole } from './image-fit'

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
  it.each([
    ['Acceso-abierto-al-conocimiento.webp', 960 / 1315],
    ['La-ciencia-en-imágenes-y-relatos.webp', 1],
    ['Psicologia-cognicion.webp', 3 / 2],
  ])('preserves the complete Summa illustration %s in cards and headers', (filename, imageRatio) => {
    for (const frame of ['16/9', '16/10', '4/3']) {
      expect(shouldShowWhole(imageRatio, frame, `/images/${filename}`)).toBe(true)
    }
  })

  it('keeps automatic fitting for other images and remote images with the same filename', () => {
    expect(shouldShowWhole(1280 / 853, '16/9', '/images/Biblioteca-de-la-ciencia.webp')).toBe(false)
    expect(shouldShowWhole(1600 / 1066, '16/9', '/images/Para-comprender-mejor-la-ciencia.webp')).toBe(false)
    expect(shouldShowWhole(3 / 2, '16/9', '/images/Ciencia-cultura-sociedad.webp')).toBe(false)
    expect(shouldShowWhole(3 / 2, '16/9', 'https://cms.example.com/images/Psicologia-cognicion.webp')).toBe(false)
    // El fondo del chimpancé ya forma parte del archivo original.
    expect(shouldShowWhole(16 / 9, '16/9', '/images/El-espiritu-de-la-ciencia.webp')).toBe(false)
  })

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

describe('scaleSizes', () => {
  it('scales every width, keeping media conditions', () => {
    expect(scaleSizes('(min-width: 1024px) 280px, (min-width: 640px) 50vw, calc(100vw - 48px)', 0.5)).toBe(
      '(min-width: 1024px) calc(280px * 0.50), (min-width: 640px) calc(50vw * 0.50), calc(calc(100vw - 48px) * 0.50)',
    )
    expect(scaleSizes('92px', 0.25)).toBe('calc(92px * 0.25)')
  })
})
