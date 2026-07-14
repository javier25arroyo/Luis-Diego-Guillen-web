import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { BG_TONES, ACCENTS, FONTS } from '../data/constants'

export type ColorScheme = 'light' | 'dark' | 'system'

export type BgTone = keyof typeof BG_TONES
export type AccentColor = keyof typeof ACCENTS
export type DisplayFont = keyof typeof FONTS

export interface Tweaks {
  bgTone: BgTone
  accent: AccentColor
  displayFont: DisplayFont
  radius: 'Recto' | 'Suave'
  colorScheme: ColorScheme
}

export const TWEAK_DEFAULTS: Tweaks = {
  bgTone: 'Bone cálido',
  accent: '#A8623B',
  displayFont: 'Newsreader',
  radius: 'Recto',
  colorScheme: 'system',
}

interface ThemeCtx {
  tweaks: Tweaks
  setTweak: <K extends keyof Tweaks>(key: K, value: Tweaks[K]) => void
}

export const ThemeContext = createContext<ThemeCtx>({
  tweaks: TWEAK_DEFAULTS,
  setTweak: () => undefined,
})

function resolveScheme(scheme: ColorScheme): 'light' | 'dark' {
  if (scheme !== 'system') return scheme
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function useTheme() {
  return useContext(ThemeContext)
}

export function useTweakState(defaults: Tweaks): [Tweaks, <K extends keyof Tweaks>(key: K, value: Tweaks[K]) => void] {
  const [tweaks, setTweaks] = useState<Tweaks>(() => {
    try {
      const saved = localStorage.getItem('ldg-tweaks')
      return saved ? { ...defaults, ...JSON.parse(saved) } : defaults
    } catch {
      return defaults
    }
  })

  const setTweak = useCallback(<K extends keyof Tweaks>(key: K, value: Tweaks[K]) => {
    setTweaks((prev) => {
      const next = { ...prev, [key]: value }
      try { localStorage.setItem('ldg-tweaks', JSON.stringify(next)) } catch { /* ignore */ }
      return next
    })
  }, [])

  /* Apply CSS custom properties */
  useEffect(() => {
    const r = document.documentElement.style
    const isDark = resolveScheme(tweaks.colorScheme) === 'dark'
    if (!isDark) {
      const tone = BG_TONES[tweaks.bgTone]
      r.setProperty('--page', tone.page)
      r.setProperty('--surface', tone.surface)
      r.setProperty('--surface-2', tone.surface2)
      r.setProperty('--hairline', tone.hair)
      r.setProperty('--hairline-soft', tone.hairSoft)
      const ac = ACCENTS[tweaks.accent]
      r.setProperty('--accent', tweaks.accent)
      r.setProperty('--accent-soft', ac.soft)
      r.setProperty('--accent-deep', ac.deep)
    } else {
      r.removeProperty('--page')
      r.removeProperty('--surface')
      r.removeProperty('--surface-2')
      r.removeProperty('--hairline')
      r.removeProperty('--hairline-soft')
      const ac = ACCENTS[tweaks.accent]
      r.setProperty('--accent', ac.soft)
      r.setProperty('--accent-soft', ac.darkSoft)
      r.setProperty('--accent-deep', tweaks.accent)
    }
    r.setProperty('--font-display', FONTS[tweaks.displayFont])
    r.setProperty('--radius', tweaks.radius === 'Suave' ? '12px' : '4px')
  }, [tweaks])

  /* Color scheme */
  useEffect(() => {
    const resolved = resolveScheme(tweaks.colorScheme)
    document.documentElement.setAttribute('data-theme', resolved)
  }, [tweaks.colorScheme])

  useEffect(() => {
    if (tweaks.colorScheme !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = () => document.documentElement.setAttribute('data-theme', mq.matches ? 'dark' : 'light')
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [tweaks.colorScheme])

  return [tweaks, setTweak] as const
}
