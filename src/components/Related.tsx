import type { Article, Podcast, Multimedia } from '../content/types'
import { Eyebrow } from './Eyebrow'
import { PH } from './PH'

type RelatedItem = Pick<Article | Podcast | Multimedia, 'id' | 'category' | 'title'>

interface RelatedProps {
  items: RelatedItem[]
  onItem: (item: RelatedItem) => void
}

export function Related({ items, onItem }: RelatedProps) {
  return (
    <div>
      <Eyebrow className="mb-6">Contenido relacionado</Eyebrow>
      <div className="grid sm:grid-cols-3 gap-6">
        {items.map((it) => (
          <button key={it.id} className="text-left group" onClick={() => onItem(it)}>
            <PH label="imagen" ratio="16/10" className="mb-3" />
            <span className="font-mono text-muted block mb-1" style={{ fontSize: 10 }}>{it.category}</span>
            <span className="display-s block group-hover:text-accent" style={{ fontSize: '1.05rem', transition: 'color 200ms' }}>{it.title}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
