import type { Article, Podcast, Multimedia } from '../content/types'
import { Eyebrow } from './Eyebrow'
import { Icon } from './Icon'
import { PH } from './PH'

type CardItem = Article | Podcast | Multimedia

interface ContentCardProps {
  item: CardItem
  kind?: 'articulo' | 'podcast' | 'multimedia'
  onClick?: () => void
}

export function ContentCard({ item, kind = 'articulo', onClick }: ContentCardProps) {
  const verb = kind === 'podcast' ? 'Escuchar' : kind === 'multimedia' ? 'Ver' : 'Leer más'
  const ph = kind === 'podcast' ? 'podcast' : kind === 'multimedia' ? 'video' : 'imagen'
  const meta = 'readTime' in item ? item.readTime : 'duration' in item ? item.duration : ''

  return (
    <article className="card rounded-token overflow-hidden flex flex-col cursor-pointer group" onClick={onClick}>
      <PH label={ph} ratio="16/10" className="!rounded-none" />
      <div className="p-6 flex flex-col flex-1">
        <Eyebrow className="mb-3" style={{ fontSize: 10 }}>{item.category}</Eyebrow>
        <h3 className="display-s mb-2 group-hover:text-accent transition-colors" style={{ transition: 'color 200ms' }}>{item.title}</h3>
        <p className="text-ink-2 text-sm leading-relaxed flex-1" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{item.excerpt}</p>
        <div className="flex items-center justify-between mt-5 pt-4 border-t border-hair-soft">
          <span className="font-mono text-muted" style={{ fontSize: 11 }}>{item.date}{meta ? ' · ' + meta : ''}</span>
          <span className="btn-link flex items-center gap-1.5">{verb} <Icon name="arrow" size={13} /></span>
        </div>
      </div>
    </article>
  )
}
