import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { useTheme } from '../hooks/useTheme'
import type { ColorScheme } from '../hooks/useTheme'
import { useSiteContent } from '../hooks/useSiteContent'

export function TopBar() {
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const site = useSiteContent()
  const { tweaks, setTweak } = useTheme()

  const cycleScheme = () => {
    const next: Record<ColorScheme, ColorScheme> = { light: 'dark', dark: 'system', system: 'light' }
    setTweak('colorScheme', next[tweaks.colorScheme])
  }

  const schemeIcon = tweaks.colorScheme === 'dark' ? 'moon' : tweaks.colorScheme === 'light' ? 'sun' : 'spark'

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const query = q.trim()
    if (query) navigate(`/articulos?q=${encodeURIComponent(query)}`)
  }

  return (
    <div className="border-b border-hair-soft" style={{ background: 'var(--surface)' }}>
      <div className="mx-auto flex items-center justify-between gap-4 h-10" style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>
          <div className="flex items-center gap-2 text-muted font-mono" style={{ fontSize: 11 }}>
            <Icon name="mail" size={13} />
            <span className="hidden sm:inline">{site.email}</span>
          </div>
        <div className="flex items-center gap-4">
          <form onSubmit={submitSearch} className="hidden md:flex items-center gap-2 border border-hair rounded-token px-3 py-1" style={{ background: 'var(--page)' }}>
            <button type="submit" aria-label="Buscar">
              <Icon name="search" size={13} className="text-muted" />
            </button>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" type="search" aria-label="Buscar artículos"
              className="bg-transparent border-none outline-none text-sm" style={{ width: 120, color: 'var(--ink)' }} />
          </form>
          <button title={`Tema: ${tweaks.colorScheme}`} aria-label={`Cambiar tema (actual: ${tweaks.colorScheme})`} onClick={cycleScheme}
            className="text-muted transition-colors hover:text-ink" style={{ lineHeight: 1, margin: -10, padding: 10 }}>
            <Icon name={schemeIcon} size={15} />
          </button>
          <button className="nav-link" style={{ fontSize: 12 }} onClick={() => navigate('/politica')}>Política del sitio</button>
          <button className="btn btn-primary" style={{ padding: '0.4em 1em', fontSize: 12 }} onClick={() => navigate('/suscribase')}>Suscríbase</button>
        </div>
      </div>
    </div>
  )
}
