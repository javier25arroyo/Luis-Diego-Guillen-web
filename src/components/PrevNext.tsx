import { Icon } from './Icon'

interface PrevNextProps {
  onPrev: () => void
  onNext: () => void
  prevLabel?: string
  nextLabel?: string
}

export function PrevNext({ onPrev, onNext, prevLabel = 'Anterior', nextLabel = 'Siguiente' }: PrevNextProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-8 border-t border-b border-hair-soft my-12">
      <button className="flex items-center gap-3 text-left group" onClick={onPrev}>
        <Icon name="arrowLeft" size={18} className="text-accent" />
        <span><span className="font-mono text-muted block" style={{ fontSize: 10 }}>{prevLabel}</span></span>
      </button>
      <button className="flex items-center gap-3 text-right group" onClick={onNext}>
        <span><span className="font-mono text-muted block" style={{ fontSize: 10 }}>{nextLabel}</span></span>
        <Icon name="arrow" size={18} className="text-accent" />
      </button>
    </div>
  )
}
