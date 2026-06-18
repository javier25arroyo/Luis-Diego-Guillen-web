import { useNavigate } from 'react-router-dom'

interface BreadcrumbItem {
  label: string
  to?: string
}

interface BreadcrumbProps {
  items: BreadcrumbItem[]
}

export function Breadcrumb({ items }: BreadcrumbProps) {
  const navigate = useNavigate()
  return (
    <nav className="flex items-center gap-2 flex-wrap" style={{ fontSize: '0.8rem' }}>
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-2">
          {it.to ? (
            <button className="link-draw text-ink-2" onClick={() => navigate(it.to!)}>{it.label}</button>
          ) : (
            <span className="text-muted">{it.label}</span>
          )}
          {i < items.length - 1 && <span className="text-muted">/</span>}
        </span>
      ))}
    </nav>
  )
}
