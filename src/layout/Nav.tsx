import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Button } from '../components/Button'
import { NAV } from '../data/constants'

export function Nav() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const navItems = NAV.filter((n) => n.id !== 'inicio')

  return (
    <header className="sticky top-0 z-40" style={{
      background: scrolled ? 'rgba(248,246,241,0.85)' : 'var(--page)',
      backdropFilter: scrolled ? 'blur(14px)' : 'none',
      borderBottom: '1px solid var(--hairline-soft)',
      transition: 'background 300ms',
    }}>
      <div className="mx-auto flex items-center justify-between h-[68px]" style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>
        <button className="flex items-baseline gap-2.5 group" onClick={() => navigate('/')}>
          <span className="display-s" style={{ fontSize: '1.35rem', letterSpacing: '-0.02em' }}>Luis Diego Guillén</span>
        </button>
        <nav className="hidden lg:flex items-center gap-7">
          {navItems.map((n) => (
            <NavLink key={n.id} to={`/${n.id}`}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <button className="lg:hidden" onClick={() => setOpen(!open)} aria-label="Menú">
          <Icon name={open ? 'close' : 'menu'} size={22} className="text-ink" />
        </button>
      </div>
      {open && (
        <div className="lg:hidden border-t border-hair-soft" style={{ background: 'var(--surface)' }}>
          <div className="flex flex-col p-4 gap-1" style={{ maxWidth: 1200, margin: '0 auto' }}>
            <NavLink to="/" className={({ isActive }) => `text-left py-2.5 px-3 rounded-token nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setOpen(false)}>Inicio</NavLink>
            {navItems.map((n) => (
              <NavLink key={n.id} to={`/${n.id}`}
                className={({ isActive }) => `text-left py-2.5 px-3 rounded-token nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setOpen(false)}>
                {n.label}
              </NavLink>
            ))}
            <div className="flex gap-2 mt-3">
              <Button variant="ghost" className="flex-1" onClick={() => { navigate('/suscribase'); setOpen(false) }}>Suscríbase</Button>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
