import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Breadcrumb } from '../components/Breadcrumb'
import { Eyebrow } from '../components/Eyebrow'
import { Icon } from '../components/Icon'
import { Reveal } from '../components/Reveal'
import { useContent } from '../hooks/useContent'
import type { Publication, PubCategory } from '../content/types'
import { PUB_CATEGORIES } from '../data/constants'

const Section = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <section className={`mx-auto ${className}`} style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>{children}</section>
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

export function PublicationsPage() {
  const navigate = useNavigate()
  const repo = useContent()
  const [publications, setPublications] = useState<Publication[]>([])
  const [cat, setCat] = useState<'todas' | PubCategory>('todas')
  const [openMenu, setOpenMenu] = useState(false)

  useEffect(() => { repo.getPublications().then(setPublications) }, [repo])

  const list = cat === 'todas' ? publications : publications.filter((p) => p.cat === cat)
  const current = cat === 'todas' ? 'Todas las categorías' : PUB_CATEGORIES.find((c) => c.id === cat)?.label

  return (
    <div>
      <Section className="pt-14 pb-6">
        <Breadcrumb items={[{ label: 'Inicio', to: '/' }, { label: 'Publicaciones' }]} />
      </Section>
      <Section className="pb-10">
        <Eyebrow className="mb-5">Obra</Eyebrow>
        <div className="flex items-end justify-between gap-6 flex-wrap">
          <h1 className="display-l">Publicaciones</h1>
          <div className="relative">
            <button className="btn btn-ghost" onClick={() => setOpenMenu(!openMenu)}>
              {current} <Icon name="chevron" size={16} />
            </button>
            {openMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-surface border border-hair rounded-token z-20 overflow-hidden" style={{ boxShadow: '0 18px 40px -16px var(--hairline)' }}>
                <button className="w-full text-left px-4 py-2.5 text-sm hover:bg-surface-2 transition-colors" onClick={() => { setCat('todas'); setOpenMenu(false) }}>Todas las categorías</button>
                {PUB_CATEGORIES.map((c) => (
                  <button key={c.id} className="w-full text-left px-4 py-2.5 text-sm hover:bg-surface-2 transition-colors border-t border-hair-soft"
                    onClick={() => { setCat(c.id as PubCategory); setOpenMenu(false) }}>{c.label}</button>
                ))}
              </div>
            )}
          </div>
        </div>
      </Section>
      <Section className="pb-24">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-7 gap-y-12">
          {list.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 60}>
              <BookCard pub={p} onClick={() => navigate(`/publicaciones/${p.slug}`)} />
            </Reveal>
          ))}
        </div>
      </Section>
    </div>
  )
}
