import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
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
  const [articles, setArticles] = useState<Article[]>([])
  const [cat, setCat] = useState('Todos')
  const [page, setPage] = useState(1)

  useEffect(() => { repo.getArticles().then(setArticles) }, [repo])

  const cats = ['Todos', ...Array.from(new Set(articles.map((a) => a.category)))]
  const list = cat === 'Todos' ? articles : articles.filter((a) => a.category === cat)

  return (
    <div>
      <Section className="pt-14 pb-6">
        <Breadcrumb items={[{ label: 'Inicio', to: '/' }, { label: 'Artículos' }]} />
      </Section>
      <Section className="pb-10">
        <Eyebrow className="mb-5">Lecturas</Eyebrow>
        <h1 className="display-l mb-8">Artículos</h1>
        <div className="flex flex-wrap gap-2.5">
          {cats.map((c) => <Tag key={c} active={cat === c} onClick={() => { setCat(c); setPage(1) }}>{c}</Tag>)}
        </div>
      </Section>
      <Section className="pb-12">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
          {list.map((a, i) => (
            <Reveal key={a.id} delay={(i % 3) * 70}>
              <ContentCard item={a} kind="articulo" onClick={() => navigate(`/articulos/${a.slug}`)} />
            </Reveal>
          ))}
        </div>
        <Pagination page={page} total={3} onPage={setPage} />
      </Section>
    </div>
  )
}
