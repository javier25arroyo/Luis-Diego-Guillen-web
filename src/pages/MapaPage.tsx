import { useNavigate } from 'react-router-dom'
import { Breadcrumb } from '../components/Breadcrumb'
import { Eyebrow } from '../components/Eyebrow'
import { Icon } from '../components/Icon'
import { NAV } from '../data/constants'

const Section = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <section className={`mx-auto ${className}`} style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>{children}</section>
)

const EXTRA = [
  { id: 'mapa', label: 'Mapa del sitio' },
  { id: 'politica', label: 'Política del sitio' },
  { id: 'suscribase', label: 'Suscríbase' },
]

export function MapaPage() {
  const navigate = useNavigate()
  const allNav = [...NAV, ...EXTRA]
  return (
    <div>
      <Section className="pt-14 pb-6">
        <Breadcrumb items={[{ label: 'Inicio', to: '/' }, { label: 'Mapa del sitio' }]} />
      </Section>
      <Section className="pb-24 max-w-3xl">
        <Eyebrow className="mb-5">Navegación</Eyebrow>
        <h1 className="display-l mb-8">Mapa del sitio</h1>
        <div className="grid sm:grid-cols-2 gap-x-10 gap-y-2 mt-4">
          {allNav.map((n) => (
            <button key={n.id} className="text-left py-3 border-b border-hair-soft flex items-center justify-between group"
              onClick={() => navigate(n.id === 'inicio' ? '/' : `/${n.id}`)}>
              <span className="display-s" style={{ fontSize: '1.05rem' }}>{n.label}</span>
              <Icon name="arrow" size={16} className="text-muted group-hover:text-accent" style={{ transition: 'color 200ms' }} />
            </button>
          ))}
        </div>
      </Section>
    </div>
  )
}
