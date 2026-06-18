import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Breadcrumb } from '../components/Breadcrumb'
import { ConversationForm } from '../components/ConversationForm'
import { Eyebrow } from '../components/Eyebrow'
import { PH } from '../components/PH'
import { PrevNext } from '../components/PrevNext'
import { Reveal } from '../components/Reveal'
import { useContent } from '../hooks/useContent'
import type { Publication } from '../content/types'

const Section = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <section className={`mx-auto ${className}`} style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>{children}</section>
)

export function PublicationDetail() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const repo = useContent()
  const [publications, setPublications] = useState<Publication[]>([])
  const [pub, setPub] = useState<Publication | null>(null)

  useEffect(() => {
    repo.getPublications().then((all) => {
      setPublications(all)
      setPub(all.find((p) => p.slug === slug) ?? all[0] ?? null)
    })
  }, [repo, slug])

  if (!pub) return null

  const idx = publications.findIndex((p) => p.slug === slug)
  const prev = publications[(idx - 1 + publications.length) % publications.length]
  const next = publications[(idx + 1) % publications.length]

  const meta: [string, string | number][] = [
    ['Género', pub.genre], ['Editorial', pub.publisher], ['Año', pub.year], ['Páginas', pub.pages],
  ]
  if (pub.awards) meta.push(['Galardones', pub.awards])

  return (
    <div>
      <Section className="pt-14 pb-6">
        <Breadcrumb items={[{ label: 'Inicio', to: '/' }, { label: 'Publicaciones', to: '/publicaciones' }, { label: pub.title }]} />
      </Section>
      <Section className="pb-16">
        <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-12 items-start">
          <Reveal>
            <div className="lg:sticky" style={{ top: 90 }}>
              <div className="rounded-token overflow-hidden" style={{ aspectRatio: '2/3', boxShadow: '0 24px 50px -20px rgba(28,26,23,0.4)' }}>
                <PH label="portada" ratio="2/3" className="h-full !rounded-none" style={{ background: 'linear-gradient(160deg, #2c2922 0%, #1C1A17 100%)' }} />
              </div>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <Eyebrow className="mb-5">{pub.genre}</Eyebrow>
            <h1 className="display-l mb-6">{pub.title}</h1>
            {pub.review && <p className="lede measure mb-8" style={{ fontStyle: 'italic' }}>{pub.review}</p>}
            <div className="prose"><p>{pub.backcover}</p></div>
            <dl className="grid sm:grid-cols-2 gap-px mt-10 rounded-token overflow-hidden" style={{ background: 'var(--hairline)' }}>
              {meta.map(([k, v]) => (
                <div key={k} className="bg-surface p-5">
                  <dt className="font-mono text-muted mb-1" style={{ fontSize: 10 }}>{String(k).toUpperCase()}</dt>
                  <dd className="display-s" style={{ fontSize: '1.05rem' }}>{v}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </Section>
      <Section className="pb-4 max-w-4xl"><div className="mx-auto" style={{ maxWidth: 'var(--measure)' }}><ConversationForm /></div></Section>
      {prev && next && (
        <Section className="pb-24 max-w-4xl">
          <div className="mx-auto" style={{ maxWidth: 'var(--measure)' }}>
            <PrevNext
              prevLabel={prev.title} nextLabel={next.title}
              onPrev={() => navigate(`/publicaciones/${prev.slug}`)}
              onNext={() => navigate(`/publicaciones/${next.slug}`)} />
          </div>
        </Section>
      )}
    </div>
  )
}
