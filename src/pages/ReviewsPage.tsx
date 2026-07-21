import { useEffect, useState } from 'react'
import { Breadcrumb } from '../components/Breadcrumb'
import { Eyebrow } from '../components/Eyebrow'
import { Icon } from '../components/Icon'
import { Pagination } from '../components/Pagination'
import { PH } from '../components/PH'
import { Reveal } from '../components/Reveal'
import { useContent } from '../hooks/useContent'
import type { Review } from '../content/types'

const Section = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <section className={`mx-auto ${className}`} style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>{children}</section>
)

export function ReviewsPage() {
  const repo = useContent()
  const [reviews, setReviews] = useState<Review[]>([])
  const [page, setPage] = useState(1)

  useEffect(() => { repo.getReviews().then(setReviews) }, [repo])

  const PAGE_SIZE = 6
  const totalPages = Math.max(1, Math.ceil(reviews.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const list = reviews.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <div>
      <Section className="pt-14 pb-6">
        <Breadcrumb items={[{ label: 'Inicio', to: '/' }, { label: 'Reseñas' }]} />
      </Section>
      <Section className="pb-10">
        <Eyebrow className="mb-5">Menciones externas</Eyebrow>
        <h1 className="display-l mb-4">Reseñas</h1>
        <p className="lede measure">Referencias externas verificables: críticas y menciones publicadas sobre la obra en medios y revistas.</p>
      </Section>
      <Section className="pb-12">
        <div className="grid md:grid-cols-2 gap-7">
          {list.map((r, i) => (
            <Reveal key={r.id} delay={(i % 2) * 80}>
              <a href={r.url} className="card rounded-token overflow-hidden flex group" style={{ textDecoration: 'none' }}>
                <PH label="fuente" ratio="1/1" className="!rounded-none shrink-0" style={{ width: 130 }} />
                <div className="p-6 flex flex-col flex-1">
                  <span className="font-mono text-accent mb-2" style={{ fontSize: 10 }}>RESEÑA</span>
                  <h3 className="display-s mb-2 group-hover:text-accent" style={{ fontSize: '1.15rem', transition: 'color 200ms' }}>{r.title}</h3>
                  <p className="text-ink-2 text-sm mb-1">sobre <span style={{ fontStyle: 'italic' }}>{r.about}</span></p>
                  <div className="flex items-center justify-between mt-auto pt-4">
                    <span className="font-mono text-muted" style={{ fontSize: 11 }}>{r.source} · {r.date}</span>
                    <span className="btn-link flex items-center gap-1.5">Ver <Icon name="external" size={13} /></span>
                  </div>
                </div>
              </a>
            </Reveal>
          ))}
        </div>
        {totalPages > 1 && <Pagination page={safePage} total={totalPages} onPage={setPage} />}
      </Section>
    </div>
  )
}
