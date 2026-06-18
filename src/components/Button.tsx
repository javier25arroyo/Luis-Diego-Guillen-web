import { Icon } from './Icon'

interface ButtonProps {
  children: React.ReactNode
  variant?: 'primary' | 'ghost' | 'link'
  onClick?: () => void
  icon?: string
  className?: string
  type?: 'button' | 'submit' | 'reset'
}

export function Button({ children, variant = 'primary', onClick, icon, className = '', type = 'button' }: ButtonProps) {
  return (
    <button type={type} className={`btn btn-${variant} ${className}`} onClick={onClick}>
      {children}{icon && <Icon name={icon} size={16} />}
    </button>
  )
}
