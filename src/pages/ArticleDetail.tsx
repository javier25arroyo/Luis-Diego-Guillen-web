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
import type { Article } from '../content/types'

const Section = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <section className={`mx-auto ${className}`} style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>{children}</section>
)

export function ArticleDetail() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const repo = useContent()
  const [articles, setArticles] = useState<Article[]>([])
  const [article, setArticle] = useState<Article | null>(null)

  useEffect(() => {
    repo.getArticles().then((all) => {
      setArticles(all)
      const found = all.find((a) => a.slug === slug) ?? all[0] ?? null
      setArticle(found)
    })
  }, [repo, slug])

  if (!article) return null

  const idx = articles.findIndex((a) => a.slug === slug)
  const prev = articles[(idx - 1 + articles.length) % articles.length]
  const next = articles[(idx + 1) % articles.length]
  const related = articles.filter((x) => x.id !== article.id).slice(0, 3)

  return (
    <div>
      <Section className="pt-14 pb-6">
        <Breadcrumb items={[{ label: 'Inicio', to: '/' }, { label: 'Artículos', to: '/articulos' }, { label: article.title }]} />
      </Section>
      <Section className="pb-10 max-w-4xl">
        <Eyebrow className="mb-5">{article.category}</Eyebrow>
        <h1 className="display-l mb-6">{article.title}</h1>
        <div className="flex items-center gap-5 flex-wrap font-mono text-muted" style={{ fontSize: 12 }}>
          <span>{article.date}</span>
          <span className="flex items-center gap-1.5"><Icon name="clock" size={13} /> {article.readTime} de lectura</span>
          <span className="flex items-center gap-1.5"><Icon name="eye" size={13} /> {article.reads.toLocaleString('es')} lecturas</span>
        </div>
      </Section>
      <Section className="pb-12 max-w-4xl"><PH label="imagen principal" ratio="21/9" /></Section>
      <Section className="pb-12">
        <div className="prose mx-auto">
          {article.body ? (
            <div dangerouslySetInnerHTML={{ __html: article.body }} />
          ) : (
            <p>{article.excerpt}</p>
          )}
          <div className="flex flex-wrap gap-2 mt-8 not-prose">
            {article.tags.map((t) => <span key={t} className="chip">#{t}</span>)}
          </div>
        </div>
      </Section>
      <Section className="pb-12 max-w-4xl"><div className="mx-auto" style={{ maxWidth: 'var(--measure)' }}><AuthorBox /></div></Section>
      <Section className="pb-12 max-w-4xl"><div className="mx-auto" style={{ maxWidth: 'var(--measure)' }}><ConversationForm /></div></Section>
      {prev && next && (
        <Section className="pb-4 max-w-4xl">
          <div className="mx-auto" style={{ maxWidth: 'var(--measure)' }}>
            <PrevNext
              prevLabel={prev.title} nextLabel={next.title}
              onPrev={() => navigate(`/articulos/${prev.slug}`)}
              onNext={() => navigate(`/articulos/${next.slug}`)} />
          </div>
        </Section>
      )}
      <Section className="pb-24"><Related items={related} onItem={(it) => navigate(`/articulos/${(it as Article).slug}`)} /></Section>
    </div>
  )
}
