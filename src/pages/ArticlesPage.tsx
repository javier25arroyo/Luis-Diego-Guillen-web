import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Breadcrumb } from '../components/Breadcrumb'
import { ContentCard } from '../components/ContentCard'
import { Eyebrow } from '../components/Eyebrow'
import { Pagination } from '../components/Pagination'
import { Reveal } from '../components/Reveal'
import { Tag } from '../components/Tag'
import { useContent } from '../hooks/useContent'
import type { Article } from '../content/types'

const Section = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <section className={`mx-auto ${className}`} style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>{children}</section>
)

export function ArticlesPage() {
  const navigate = useNavigate()
  const repo = useContent()
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const [articles, setArticles] = useState<Article[]>([])
  const [cat, setCat] = useState('Todos')
  const [page, setPage] = useState(1)

  useEffect(() => { repo.getArticles().then(setArticles) }, [repo])
  useEffect(() => { setPage(1) }, [q, cat])

  const PAGE_SIZE = 9
  const cats = ['Todos', ...Array.from(new Set(articles.map((a) => a.category)))]
  const byCategory = cat === 'Todos' ? articles : articles.filter((a) => a.category === cat)
  const needle = q.trim().toLowerCase()
  const filtered = needle
    ? byCategory.filter((a) => a.title.toLowerCase().includes(needle) || a.excerpt.toLowerCase().includes(needle))
    : byCategory
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const list = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const clearSearch = () => setSearchParams((prev) => { prev.delete('q'); return prev })

  return (
    <div>
      <Section className="pt-14 pb-6">
        <Breadcrumb items={[{ label: 'Inicio', to: '/' }, { label: 'Artículos' }]} />
      </Section>
      <Section className="pb-10">
        <Eyebrow className="mb-5">Lecturas</Eyebrow>
        <h1 className="display-l mb-8">Artículos</h1>
        {q && (
          <div className="flex items-center gap-3 mb-6 text-sm text-ink-2">
            <span>Resultados para <strong className="text-ink">&ldquo;{q}&rdquo;</strong> ({filtered.length})</span>
            <button className="btn-link" onClick={clearSearch}>Quitar búsqueda</button>
          </div>
        )}
        <div className="flex flex-wrap gap-2.5">
          {cats.map((c) => <Tag key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Tag>)}
        </div>
      </Section>
      <Section className="pb-12">
        {list.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
            {list.map((a, i) => (
              <Reveal key={a.id} delay={(i % 3) * 70}>
                <ContentCard item={a} kind="articulo" onClick={() => navigate(`/articulos/${a.slug}`)} />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-ink-2">
            No hay artículos que coincidan{q ? <> con &ldquo;{q}&rdquo;</> : ' con este filtro'}.
          </div>
        )}
        {totalPages > 1 && <Pagination page={safePage} total={totalPages} onPage={setPage} />}
      </Section>
    </div>
  )
}
