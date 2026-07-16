import { useEffect, useState } from 'react'
import { Eyebrow } from '../components/Eyebrow'
import { useSiteContent } from '../hooks/useSiteContent'

export function NewsCarousel() {
  const site = useSiteContent()
  const [i, setI] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setI((p) => (p + 1) % site.home.news.length), 4500)
    return () => clearInterval(t)
  }, [site.home.news.length])

  if (!site.home.news.length) return null

  return (
    <div className="lg:hidden border-b border-hair-soft overflow-hidden" style={{ background: 'var(--surface-2)' }}>
      <div className="mx-auto flex items-center gap-3 py-2.5" style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>
        <Eyebrow className="shrink-0" style={{ fontSize: 9 }}>Últimas</Eyebrow>
        <div className="overflow-hidden flex-1">
          <p className="text-sm text-ink-2 whitespace-nowrap overflow-hidden text-ellipsis"
            key={i} style={{ animation: 'riseIn 0.5s var(--ease)' }}>
            {site.home.news[i]?.text}
          </p>
        </div>
      </div>
    </div>
  )
}
