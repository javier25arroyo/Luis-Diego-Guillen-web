import { Icon } from './Icon'

interface PaginationProps {
  page?: number
  total?: number
  onPage?: (n: number) => void
}

export function Pagination({ page = 1, total = 3, onPage = () => undefined }: PaginationProps) {
  return (
    <div className="flex items-center justify-center gap-2 mt-14">
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
        <button key={n} onClick={() => onPage(n)}
          className="font-mono text-sm w-10 h-10 rounded-token border transition-all"
          style={{
            borderColor: n === page ? 'var(--ink)' : 'var(--hairline)',
            background: n === page ? 'var(--ink)' : 'transparent',
            color: n === page ? 'var(--page)' : 'var(--ink-2)',
          }}>
          {n}
        </button>
      ))}
      <button onClick={() => onPage(Math.min(page + 1, total))}
        className="font-mono text-sm h-10 px-4 rounded-token border border-hair text-ink-2 flex items-center gap-2 transition-all hover:text-ink">
        siguiente <Icon name="arrow" size={14} />
      </button>
    </div>
  )
}
