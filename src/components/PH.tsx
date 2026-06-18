interface PHProps {
  label?: string
  ratio?: string
  className?: string
  style?: React.CSSProperties
}

export function PH({ label = 'imagen', ratio = '16/10', className = '', style = {} }: PHProps) {
  return (
    <div className={`ph rounded-token ${className}`} style={{ aspectRatio: ratio, ...style }}>
      <span className="ph-label">{label}</span>
    </div>
  )
}
