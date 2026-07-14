import { Icon } from './Icon'

interface PaginationProps {
  page?: number
  total?: number
  onPage?: (n: number) => void
}

export function Pagination({ page = 1, total = 3, onPage = () => undefined }: PaginationProps) {
  const atFirst = page <= 1
  const atLast = page >= total

  const btnBase: React.CSSProperties = {
    borderColor: 'var(--hairline)',
    background: 'transparent',
    color: 'var(--ink-2)',
  }

  return (
    <div className="flex items-center justify-center gap-2 mt-14">
      <button
        onClick={() => !atFirst && onPage(page - 1)}
        disabled={atFirst}
        className="font-mono text-sm h-10 px-4 rounded-token border flex items-center gap-2 transition-all"
        style={{
          ...btnBase,
          opacity: atFirst ? 0.35 : 1,
          cursor: atFirst ? 'default' : 'pointer',
        }}
      >
        <Icon name="arrow" size={14} className="rotate-180" /> anterior
      </button>
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          onClick={() => onPage(n)}
          className="font-mono text-sm w-10 h-10 rounded-token border flex items-center justify-center transition-all"
          style={{
            borderColor: n === page ? 'var(--ink)' : 'var(--hairline)',
            background: n === page ? 'var(--ink)' : 'transparent',
            color: n === page ? 'var(--page)' : 'var(--ink-2)',
          }}
        >
          {n}
        </button>
      ))}
      <button
        onClick={() => !atLast && onPage(Math.min(page + 1, total))}
        disabled={atLast}
        className="font-mono text-sm h-10 px-4 rounded-token border flex items-center gap-2 transition-all hover:text-ink"
        style={{
          ...btnBase,
          opacity: atLast ? 0.35 : 1,
          cursor: atLast ? 'default' : 'pointer',
        }}
      >
        siguiente <Icon name="arrow" size={14} />
      </button>
    </div>
  )
}
