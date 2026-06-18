import { useEffect, useState } from 'react'
import { Eyebrow } from '../components/Eyebrow'
import { NEWS } from '../data/constants'

export function NewsCarousel() {
  const [i, setI] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setI((p) => (p + 1) % NEWS.length), 4500)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="lg:hidden border-b border-hair-soft overflow-hidden" style={{ background: 'var(--surface-2)' }}>
      <div className="mx-auto flex items-center gap-3 py-2.5" style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>
        <Eyebrow className="shrink-0" style={{ fontSize: 9 }}>Últimas</Eyebrow>
        <div className="overflow-hidden flex-1">
          <p className="text-sm text-ink-2 whitespace-nowrap overflow-hidden text-ellipsis"
            key={i} style={{ animation: 'riseIn 0.5s var(--ease)' }}>
            {NEWS[i].text}
          </p>
        </div>
      </div>
    </div>
  )
}
