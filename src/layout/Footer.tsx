import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Eyebrow } from '../components/Eyebrow'
import { SITE } from '../data/constants'

const footerColumns = [
  {
    title: 'Explorar',
    links: [
      ['Artículos', '/articulos'],
      ['Publicaciones', '/publicaciones'],
      ['Podcasts', '/podcasts'],
      ['Multimedia', '/multimedia'],
      ['Reseñas', '/resenas'],
    ] as [string, string][],
  },
  {
    title: 'Proyecto',
    links: [
      ['Summa Scientiae', '/summa'],
      ['El autor', '/autor'],
      ['Contáctenos', '/contacto'],
      ['Suscríbase', '/suscribase'],
    ] as [string, string][],
  },
  {
    title: 'El sitio',
    links: [
      ['Mapa del sitio', '/mapa'],
      ['Política del sitio', '/politica'],
      ['Privacidad', '/politica'],
      ['Participación', '/politica'],
    ] as [string, string][],
  },
]

const featureLinks = [
  ['Obra publicada', '/publicaciones', 'book'],
  ['Conversaciones', '/podcasts', 'headphones'],
  ['Archivo multimedia', '/multimedia', 'play'],
] as const

const currentYear = new Date().getFullYear()

function FooterColumn({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <nav aria-label={title}>
      <Eyebrow className="mb-4 site-footer__eyebrow">{title}</Eyebrow>
      <ul className="site-footer__list">
        {links.map(([label, to]) => (
          <li key={label}>
            <Link className="site-footer__link" to={to}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function FeatureLink({ label, to, icon }: { label: string; to: string; icon: string }) {
  return (
    <Link className="site-footer__feature" to={to}>
      <span className="site-footer__feature-icon">
        <Icon name={icon} size={16} />
      </span>
      <span>{label}</span>
    </Link>
  )
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <section className="site-footer__lead" aria-labelledby="footer-title">
          <div>
            <Eyebrow className="mb-4 site-footer__eyebrow">Revista digital</Eyebrow>
            <h2 id="footer-title" className="site-footer__title">
              {SITE.name}
            </h2>
            <p className="site-footer__summary">
              {SITE.tagline}. Psicología, ciencia cognitiva, divulgación y pensamiento crítico para leer el mundo con mayor claridad.
            </p>
          </div>
          <div className="site-footer__actions" aria-label="Acciones principales">
            <Link className="site-footer__button" to="/suscribase">
              Suscríbase
              <Icon name="arrow" size={16} />
            </Link>
            <a className="site-footer__button site-footer__button--ghost" href={`mailto:${SITE.email}`}>
              <Icon name="mail" size={15} />
              Escribir
            </a>
          </div>
        </section>

        <div className="site-footer__features" aria-label="Áreas destacadas">
          {featureLinks.map(([label, to, icon]) => (
            <FeatureLink key={label} label={label} to={to} icon={icon} />
          ))}
        </div>

        <div className="site-footer__grid">
          <div className="site-footer__brand">
            <Link className="site-footer__brand-name" to="/">
              {SITE.name}
            </Link>
            <p>{SITE.roles}</p>
            <a className="site-footer__mail" href={`mailto:${SITE.email}`}>
              <Icon name="mail" size={14} />
              {SITE.email}
            </a>
          </div>

          {footerColumns.map((column) => (
            <FooterColumn key={column.title} {...column} />
          ))}
        </div>

        <div className="site-footer__bottom">
          <div className="site-footer__legal">
            <p>© {currentYear} {SITE.name}. Contenido bajo licencia {SITE.license}.</p>
            <p>Aviso de integridad científica: prohibido el uso comercial, la modificación o la divulgación pseudocientífica o descontextualizada de este contenido.</p>
          </div>
          <div className="site-footer__license" aria-label="Licencia del contenido">
            CC BY-NC-ND 4.0
          </div>
        </div>
      </div>
    </footer>
  )
}
