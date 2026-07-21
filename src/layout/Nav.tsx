import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Button } from '../components/Button'
import { useSiteContent } from '../hooks/useSiteContent'

export function Nav() {
  const navigate = useNavigate()
  const site = useSiteContent()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const navItems = site.nav.filter((n) => n.id !== 'inicio')

  return (
    <header className={`site-nav sticky top-0 z-40 ${scrolled ? 'site-nav--scrolled' : ''}`}>
      <div className="mx-auto flex items-center justify-between h-[68px]" style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>
        <Link className="flex items-baseline gap-2.5 group" to="/">
          <span className="display-s" style={{ fontSize: '1.35rem', letterSpacing: '-0.02em' }}>{site.siteName}</span>
        </Link>
        <nav className="hidden lg:flex items-center gap-7">
          {navItems.map((n) => (
            <NavLink key={n.id} to={`/${n.id}`}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <button className="lg:hidden" style={{ margin: -10, padding: 10 }} onClick={() => setOpen(!open)} aria-label="Menú" aria-expanded={open} aria-controls="mobile-nav">
          <Icon name={open ? 'close' : 'menu'} size={22} className="text-ink" />
        </button>
      </div>
      {open && (
        <div id="mobile-nav" className="lg:hidden border-t border-hair-soft" style={{ background: 'var(--surface)' }}>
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
