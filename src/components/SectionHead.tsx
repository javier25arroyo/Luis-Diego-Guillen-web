import { Icon } from './Icon'
import { Eyebrow } from './Eyebrow'

interface SectionHeadProps {
  eyebrow?: string
  title: React.ReactNode
  action?: string
  onAction?: () => void
}

export function SectionHead({ eyebrow, title, action, onAction }: SectionHeadProps) {
  return (
    <div className="flex items-end justify-between gap-6 mb-10 flex-wrap">
      <div>
        {eyebrow && <Eyebrow className="mb-3">{eyebrow}</Eyebrow>}
        <h2 className="display-l">{title}</h2>
      </div>
      {action && (
        <button className="btn-link link-draw flex items-center gap-2 pb-1" onClick={onAction}>
          {action} <Icon name="arrow" size={16} />
        </button>
      )}
    </div>
  )
}
