import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Breadcrumb } from '../components/Breadcrumb'
import { ContentCard } from '../components/ContentCard'
import { Eyebrow } from '../components/Eyebrow'
import { Pagination } from '../components/Pagination'
import { Reveal } from '../components/Reveal'
import { useContent } from '../hooks/useContent'
import type { Podcast, Multimedia } from '../content/types'

const Section = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <section className={`mx-auto ${className}`} style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>{children}</section>
)

interface MediaListPageProps {
  kind: 'podcast' | 'multimedia'
}

export function MediaListPage({ kind }: MediaListPageProps) {
  const navigate = useNavigate()
  const repo = useContent()
  const [items, setItems] = useState<(Podcast | Multimedia)[]>([])
  const [page, setPage] = useState(1)

  useEffect(() => {
    if (kind === 'podcast') repo.getPodcasts().then(setItems)
    else repo.getMultimedia().then(setItems)
    setPage(1)
  }, [repo, kind])

  const PAGE_SIZE = 9
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageItems = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const title = kind === 'podcast' ? 'Podcasts' : 'Multimedia'
  const eyebrow = kind === 'podcast' ? 'Escuchar' : 'Ver'
  const basePath = kind === 'podcast' ? '/podcasts' : '/multimedia'

  return (
    <div>
      <Section className="pt-14 pb-6">
        <Breadcrumb items={[{ label: 'Inicio', to: '/' }, { label: title }]} />
      </Section>
      <Section className="pb-10">
        <Eyebrow className="mb-5">{eyebrow}</Eyebrow>
        <h1 className="display-l">{title}</h1>
      </Section>
      <Section className="pb-12">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
          {pageItems.map((it, i) => (
            <Reveal key={it.id} delay={(i % 3) * 70}>
              <ContentCard item={it} kind={kind} onClick={() => navigate(`${basePath}/${it.slug}`)} />
            </Reveal>
          ))}
        </div>
        {totalPages > 1 && <Pagination page={safePage} total={totalPages} onPage={setPage} />}
      </Section>
    </div>
  )
}
