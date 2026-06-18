interface TagProps {
  children: React.ReactNode
  active?: boolean
  onClick?: () => void
}

export function Tag({ children, active, onClick }: TagProps) {
  return (
    <button className={`chip ${active ? 'chip-active' : ''}`} onClick={onClick}>
      {children}
    </button>
  )
}
