import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Eyebrow } from '../components/Eyebrow'
import { SITE } from '../data/constants'

const cols = [
  { h: 'Explorar', links: [['Artículos', '/articulos'], ['Publicaciones', '/publicaciones'], ['Podcasts', '/podcasts'], ['Multimedia', '/multimedia'], ['Reseñas', '/resenas']] as [string, string][] },
  { h: 'Proyecto', links: [['Summa Scientiae', '/summa'], ['El autor', '/autor'], ['Contáctenos', '/contacto'], ['Suscríbase', '/suscribase']] as [string, string][] },
  { h: 'El sitio', links: [['Mapa del sitio', '/mapa'], ['Política del sitio', '/politica'], ['Privacidad', '/politica'], ['Participación', '/politica']] as [string, string][] },
]

export function Footer() {
  const navigate = useNavigate()
  return (
    <footer className="bg-ink-block mt-24" style={{ color: 'var(--page)' }}>
      <div className="mx-auto py-16" style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>
        <div className="grid lg:grid-cols-[1.4fr_repeat(3,1fr)] gap-10 mb-14">
          <div>
            <div className="font-display mb-3" style={{ fontSize: '1.4rem', color: 'var(--page)' }}>Luis Diego Guillén</div>
            <p className="text-sm leading-relaxed mb-5" style={{ color: 'rgba(248,246,241,0.65)', maxWidth: 320 }}>{SITE.tagline}. Psicólogo, científico cognitivo y escritor.</p>
            <div className="flex items-center gap-2 font-mono" style={{ fontSize: 12, color: 'rgba(248,246,241,0.65)' }}>
              <Icon name="mail" size={14} /> {SITE.email}
            </div>
          </div>
          {cols.map((c) => (
            <div key={c.h}>
              <Eyebrow className="mb-4" style={{ color: 'var(--accent-soft)' }}>{c.h}</Eyebrow>
              <ul className="flex flex-col gap-2.5">
                {c.links.map(([label, to]) => (
                  <li key={label}>
                    <button className="text-sm transition-opacity hover:opacity-100"
                      style={{ color: 'rgba(248,246,241,0.7)', opacity: 0.85 }}
                      onClick={() => navigate(to)}>{label}</button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="pt-8 flex flex-col lg:flex-row justify-between gap-5" style={{ borderTop: '1px solid rgba(248,246,241,0.12)' }}>
          <div className="font-mono leading-relaxed" style={{ fontSize: 11, color: 'rgba(248,246,241,0.5)', maxWidth: 560 }}>
            <p className="mb-2">© 2026 Luis Diego Guillén. Contenido bajo licencia {SITE.license}.</p>
            <p>Aviso de integridad científica: prohibido el uso comercial, la modificación o la divulgación pseudocientífica o descontextualizada de este contenido.</p>
          </div>
          <div className="flex items-start gap-2 shrink-0">
            <span className="font-mono px-2 py-1 rounded-token" style={{ fontSize: 10, border: '1px solid rgba(248,246,241,0.2)', color: 'rgba(248,246,241,0.6)' }}>CC BY-NC-ND 4.0</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
