import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AuthorBox } from '../components/AuthorBox'
import { Breadcrumb } from '../components/Breadcrumb'
import { ConversationForm } from '../components/ConversationForm'
import { Eyebrow } from '../components/Eyebrow'
import { Icon } from '../components/Icon'
import { PH } from '../components/PH'
import { PrevNext } from '../components/PrevNext'
import { Related } from '../components/Related'
import { useContent } from '../hooks/useContent'
import type { Podcast, Multimedia } from '../content/types'

const Section = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <section className={`mx-auto ${className}`} style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>{children}</section>
)

interface MediaDetailProps {
  kind: 'podcast' | 'multimedia'
}

export function MediaDetail({ kind }: MediaDetailProps) {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const repo = useContent()
  const [items, setItems] = useState<(Podcast | Multimedia)[]>([])
  const [item, setItem] = useState<Podcast | Multimedia | null>(null)

  useEffect(() => {
    const load = kind === 'podcast' ? repo.getPodcasts() : repo.getMultimedia()
    load.then((all) => {
      setItems(all)
      setItem(all.find((x) => x.slug === slug) ?? all[0] ?? null)
    })
  }, [repo, kind, slug])

  if (!item) return null

  const idx = items.findIndex((x) => x.slug === slug)
  const prev = items[(idx - 1 + items.length) % items.length]
  const next = items[(idx + 1) % items.length]
  const related = items.filter((x) => x.id !== item.id).slice(0, 3)
  const basePath = kind === 'podcast' ? '/podcasts' : '/multimedia'
  const listLabel = kind === 'podcast' ? 'Podcasts' : 'Multimedia'

  return (
    <div>
      <Section className="pt-14 pb-6">
        <Breadcrumb items={[{ label: 'Inicio', to: '/' }, { label: listLabel, to: basePath }, { label: item.title }]} />
      </Section>
      <Section className="pb-10 max-w-4xl">
        <Eyebrow className="mb-5">{item.category}</Eyebrow>
        <h1 className="display-l mb-6">{item.title}</h1>
        <div className="flex items-center gap-5 flex-wrap font-mono text-muted" style={{ fontSize: 12 }}>
          <span>{item.date}</span>
          <span>{item.duration}</span>
          <span className="flex items-center gap-1.5">
            <Icon name={kind === 'podcast' ? 'headphones' : 'play'} size={13} />
            {item.plays.toLocaleString('es')} reproducciones
          </span>
        </div>
      </Section>
      <Section className="pb-12 max-w-4xl">
        <div className="rounded-token overflow-hidden border border-hair" style={{ background: 'var(--ink)' }}>
          <PH label={kind === 'podcast' ? 'audio' : 'video'} ratio={kind === 'podcast' ? '21/6' : '16/9'}
            className="!rounded-none" style={{ background: 'linear-gradient(135deg, #2c2922, #1C1A17)' }} />
        </div>
      </Section>
      <Section className="pb-12">
        <div className="prose mx-auto">
          <p>{item.excerpt}</p>
          <p>Esta es una pieza de muestra. {kind === 'podcast' ? 'El episodio' : 'La pieza'} explora el tema con rigor y claridad.</p>
        </div>
      </Section>
      <Section className="pb-12 max-w-4xl"><div className="mx-auto" style={{ maxWidth: 'var(--measure)' }}><AuthorBox /></div></Section>
      <Section className="pb-4 max-w-4xl"><div className="mx-auto" style={{ maxWidth: 'var(--measure)' }}><ConversationForm /></div></Section>
      {prev && next && (
        <Section className="pb-4 max-w-4xl">
          <div className="mx-auto" style={{ maxWidth: 'var(--measure)' }}>
            <PrevNext
              prevLabel={prev.title} nextLabel={next.title}
              onPrev={() => navigate(`${basePath}/${prev.slug}`)}
              onNext={() => navigate(`${basePath}/${next.slug}`)} />
          </div>
        </Section>
      )}
      <Section className="pb-24"><Related items={related} onItem={(it) => navigate(`${basePath}/${it.id}`)} /></Section>
    </div>
  )
}
