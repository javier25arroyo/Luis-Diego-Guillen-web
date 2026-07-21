import { Link } from 'react-router-dom'

interface BreadcrumbItem {
  label: string
  to?: string
}

interface BreadcrumbProps {
  items: BreadcrumbItem[]
}

export function Breadcrumb({ items }: BreadcrumbProps) {
  return (
    <nav aria-label="Miga de pan" className="flex items-center gap-2 flex-wrap" style={{ fontSize: '0.8rem' }}>
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-2">
          {it.to ? (
            <Link className="link-draw text-ink-2" to={it.to}>{it.label}</Link>
          ) : (
            <span className="text-muted" aria-current="page">{it.label}</span>
          )}
          {i < items.length - 1 && <span className="text-muted" aria-hidden="true">/</span>}
        </span>
      ))}
    </nav>
  )
}
