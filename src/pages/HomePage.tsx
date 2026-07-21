import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { ContentCard } from '../components/ContentCard'
import { Eyebrow } from '../components/Eyebrow'
import { Icon } from '../components/Icon'
import { PH } from '../components/PH'
import { Reveal } from '../components/Reveal'
import { SectionHead } from '../components/SectionHead'
import { useContent } from '../hooks/useContent'
import { useSiteContent } from '../hooks/useSiteContent'
import { emphasize } from '../lib/emphasis'
import type { Article, Publication, Podcast, Multimedia } from '../content/types'

const Section = ({ children, className = '', style = {} }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) => (
  <section className={`mx-auto ${className}`} style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24, ...style }}>{children}</section>
)

function BookCard({ pub, onClick }: { pub: Publication; onClick: () => void }) {
  const [h, setH] = useState(false)
  return (
    <button className="text-left group" onClick={onClick} onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}>
      <div className="relative overflow-hidden rounded-token mb-3" style={{ aspectRatio: '2/3', boxShadow: '0 14px 30px -16px var(--hairline)' }}>
        <div className="ph absolute inset-0 !rounded-none flex-col gap-2 p-5 justify-end items-start" style={{ background: 'linear-gradient(160deg, #2c2922 0%, #1C1A17 100%)' }}>
          <span className="font-display" style={{ fontSize: '1.05rem', color: 'var(--page)', lineHeight: 1.15 }}>{pub.title}</span>
          <span className="font-mono" style={{ fontSize: 9, color: 'color-mix(in oklab, var(--page) 50%, transparent)' }}>{pub.year}</span>
        </div>
        <div className="absolute inset-0 flex items-center justify-center transition-opacity duration-300" style={{ background: 'color-mix(in oklab, var(--accent) 92%, transparent)', opacity: h ? 1 : 0 }}>
          <span className="flex items-center gap-2 font-mono" style={{ fontSize: 12, color: 'var(--page)', letterSpacing: '0.05em' }}>Ver ficha <Icon name="arrow" size={14} /></span>
        </div>
      </div>
      <span className="font-mono text-muted block" style={{ fontSize: 10 }}>{pub.genre}</span>
      <span className="display-s block mt-1 group-hover:text-accent" style={{ fontSize: '1rem', transition: 'color 200ms' }}>{pub.title}</span>
    </button>
  )
}

function SimpleList({ items, kind, onItem }: { items: (Podcast | Multimedia)[]; kind: string; onItem: (it: Podcast | Multimedia) => void }) {
  return (
    <ul className="flex flex-col">
      {items.map((it) => (
        <li key={it.id}>
          <button className="w-full text-left py-5 border-t border-hair-soft flex items-center gap-5 group" onClick={() => onItem(it)}>
            <div className="shrink-0 w-12 h-12 rounded-token flex items-center justify-center border border-hair text-accent transition-colors group-hover:bg-accent group-hover:text-onaccent" style={{ background: 'var(--surface)' }}>
              <Icon name={kind === 'podcast' ? 'headphones' : 'play'} size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <span className="font-mono text-muted block mb-0.5" style={{ fontSize: 10 }}>{it.category} · {it.duration}</span>
              <span className="display-s block group-hover:text-accent truncate" style={{ fontSize: '1.1rem', transition: 'color 200ms' }}>{it.title}</span>
            </div>
            <Icon name="arrow" size={18} className="text-muted shrink-0 group-hover:text-accent" style={{ transition: 'color 200ms' }} />
          </button>
        </li>
      ))}
    </ul>
  )
}

export function HomePage() {
  const navigate = useNavigate()
  const repo = useContent()
  const site = useSiteContent()
  const [articles, setArticles] = useState<Article[]>([])
  const [publications, setPublications] = useState<Publication[]>([])
  const [podcasts, setPodcasts] = useState<Podcast[]>([])
  const [multimedia, setMultimedia] = useState<Multimedia[]>([])

  useEffect(() => {
    repo.getArticles().then(setArticles)
    repo.getPublications().then(setPublications)
    repo.getPodcasts().then(setPodcasts)
    repo.getMultimedia().then(setMultimedia)
  }, [repo])

  return (
    <div>
      {/* Hero */}
      <Section className="pt-20 pb-16 lg:pt-28 lg:pb-24">
        <div className="grid lg:grid-cols-[1.25fr_0.75fr] gap-12 items-center">
          <div>
            <Reveal><Eyebrow className="mb-6">{site.home.heroEyebrow}</Eyebrow></Reveal>
            <Reveal delay={80}>
              <h1 className="display-xl mb-7">
                {site.home.heroTitle.split('\n').map((line, index) => (
                  <span key={`${index}-${line}`}>
                    {index > 0 && <br />}
                    {emphasize(line)}
                  </span>
                ))}
              </h1>
            </Reveal>
            <Reveal delay={160}>
              <p className="lede measure mb-9">{site.home.heroLead}</p>
            </Reveal>
            <Reveal delay={240}>
              <div className="flex flex-wrap gap-3">
                <Button icon="arrow" onClick={() => navigate('/articulos')}>Explorar artículos</Button>
                <Button variant="ghost" onClick={() => navigate('/summa')}>{emphasize(site.home.summaTitle)}</Button>
              </div>
            </Reveal>
          </div>
          <Reveal delay={200}>
            <button className="relative text-left w-full" onClick={() => navigate(`/articulos/${site.home.heroFeaturedSlug}`)}>
              <PH label={site.home.heroImageLabel} ratio="3/4" />
              <div className="absolute -bottom-5 -left-5 bg-surface border border-hair rounded-token px-5 py-3.5 shadow-sm hidden sm:block">
                <div className="font-mono text-muted" style={{ fontSize: 10 }}>EN PORTADA</div>
                <div className="display-s" style={{ fontSize: '1rem' }}>{site.home.heroFeaturedTitle}</div>
              </div>
            </button>
          </Reveal>
        </div>
      </Section>

      {/* Ticker */}
      <div className="border-y border-hair-soft" style={{ background: 'var(--surface)' }}>
        <Section className="py-4 flex items-center gap-6 overflow-hidden">
          <span className="eyebrow shrink-0">Últimas noticias</span>
          <div className="flex gap-10 overflow-hidden flex-1">
            {site.home.news.map((n) => (
              <div key={n.id} className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-muted" style={{ fontSize: 11 }}>{n.date}</span>
                <span className="text-sm text-ink-2">{n.text}</span>
                <span className="text-muted">·</span>
              </div>
            ))}
          </div>
        </Section>
      </div>

      {/* Artículos */}
      <Section className="py-20">
        <SectionHead eyebrow={site.home.articlesEyebrow} title={<>Artículos <em className="accent-em">recientes</em></>} action="Ver todos" onAction={() => navigate('/articulos')} />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
          {articles.slice(0, 3).map((a, i) => (
            <Reveal key={a.id} delay={i * 80}>
              <ContentCard item={a} kind="articulo" onClick={() => navigate(`/articulos/${a.slug}`)} />
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Publicaciones */}
      <div style={{ background: 'var(--surface)' }} className="border-y border-hair-soft">
        <Section className="py-20">
          <SectionHead eyebrow={site.home.publicationsEyebrow} title={<>Publicaciones <em className="accent-em">destacadas</em></>} action="Toda la obra" onAction={() => navigate('/publicaciones')} />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {publications.slice(0, 4).map((p, i) => (
              <Reveal key={p.id} delay={i * 70}>
                <BookCard pub={p} onClick={() => navigate(`/publicaciones/${p.slug}`)} />
              </Reveal>
            ))}
          </div>
        </Section>
      </div>

      {/* Summa feature */}
      <Section className="py-20">
        <div className="bg-ink-block rounded-token overflow-hidden grid lg:grid-cols-2" style={{ color: 'var(--page)' }}>
          <div className="p-10 lg:p-14 flex flex-col justify-center">
            <Eyebrow className="mb-5" style={{ color: 'var(--accent-soft)' }}>{site.home.summaEyebrow}</Eyebrow>
            <h2 className="font-display mb-5" style={{ fontSize: 'clamp(2rem,3.5vw,3rem)', lineHeight: 1.08, color: 'var(--page)' }}>{emphasize(site.home.summaTitle)}</h2>
            <p className="leading-relaxed mb-7" style={{ color: 'color-mix(in oklab, var(--page) 72%, transparent)', maxWidth: 440 }}>{emphasize(site.home.summaLead)}</p>
            <div><button className="btn" style={{ background: 'var(--accent)', color: 'var(--page)' }} onClick={() => navigate('/summa')}>Conocer el proyecto <Icon name="arrow" size={16} /></button></div>
          </div>
          <div className="grid grid-cols-2 gap-px" style={{ background: 'color-mix(in oklab, var(--page) 10%, transparent)' }}>
            {site.summa.areas.slice(0, 4).map((s, idx) => (
              <button key={s.id} className="bg-ink-block p-7 text-left transition-colors" style={{ background: 'var(--ink)' }} onClick={() => navigate('/summa')}>
                <span className="font-mono block mb-2" style={{ fontSize: 10, color: 'var(--accent-soft)' }}>0{idx + 1}</span>
                <span className="display-s block" style={{ fontSize: '1.05rem', color: 'var(--page)' }}>{s.title}</span>
              </button>
            ))}
          </div>
        </div>
      </Section>

      {/* Podcasts + Multimedia */}
      <Section className="py-20 grid lg:grid-cols-2 gap-14">
        <div>
          <SectionHead eyebrow={site.home.podcastsEyebrow} title="Podcasts" action="Todos" onAction={() => navigate('/podcasts')} />
          <SimpleList items={podcasts.slice(0, 3)} kind="podcast" onItem={(it) => navigate(`/podcasts/${it.slug}`)} />
        </div>
        <div>
          <SectionHead eyebrow={site.home.multimediaEyebrow} title="Multimedia" action="Todo" onAction={() => navigate('/multimedia')} />
          <SimpleList items={multimedia.slice(0, 3)} kind="multimedia" onItem={(it) => navigate(`/multimedia/${it.slug}`)} />
        </div>
      </Section>

      {/* Newsletter */}
      <Section className="pb-24">
        <div className="bg-surface-2 rounded-token p-10 lg:p-14 text-center border border-hair-soft">
          <Eyebrow className="mb-4">{site.home.newsletterEyebrow}</Eyebrow>
          <h2 className="display-l mb-4">{site.home.newsletterTitle}</h2>
          <p className="text-ink-2 mb-8 mx-auto measure">{site.home.newsletterLead}</p>
          <form className="flex flex-wrap gap-3 justify-center max-w-md mx-auto" onSubmit={(e) => e.preventDefault()}>
            <input className="field flex-1" type="email" placeholder="Su correo electrónico" style={{ minWidth: 220 }} />
            <Button type="submit">Suscríbase</Button>
          </form>
        </div>
      </Section>
    </div>
  )
}
