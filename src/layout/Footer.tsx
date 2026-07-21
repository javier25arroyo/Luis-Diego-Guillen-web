import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Eyebrow } from '../components/Eyebrow'
import { useSiteContent } from '../hooks/useSiteContent'
import { emphasize } from '../lib/emphasis'

function FooterColumn({ title, links }: { title: string; links: { label: string; to: string }[] }) {
  return (
    <nav aria-label={title}>
      <Eyebrow className="mb-4 site-footer__eyebrow">{title}</Eyebrow>
      <ul className="site-footer__list">
        {links.map(({ label, to }) => (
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
  const site = useSiteContent()
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <section className="site-footer__lead" aria-labelledby="footer-title">
          <div>
            <Eyebrow className="mb-4 site-footer__eyebrow">{site.footer.eyebrow}</Eyebrow>
            <h2 id="footer-title" className="site-footer__title">
              {site.siteName}
            </h2>
            <p className="site-footer__summary">
              {emphasize(site.footer.summary)}
            </p>
          </div>
          <div className="site-footer__actions" aria-label="Acciones principales">
            <Link className="site-footer__button" to="/suscribase">
              {site.footer.subscribeLabel}
              <Icon name="arrow" size={16} />
            </Link>
            <a className="site-footer__button site-footer__button--ghost" href={`mailto:${site.email}`}>
              <Icon name="mail" size={15} />
              {site.footer.emailLabel}
            </a>
          </div>
        </section>

        <div className="site-footer__features" aria-label="Áreas destacadas">
          {site.footer.features.map(({ label, to, icon }) => (
            <FeatureLink key={label} label={label} to={to} icon={icon} />
          ))}
        </div>

        <div className="site-footer__grid">
          <div className="site-footer__brand">
            <Link className="site-footer__brand-name" to="/">
              {site.siteName}
            </Link>
            <p>{site.roles}</p>
            <a className="site-footer__mail" href={`mailto:${site.email}`}>
              <Icon name="mail" size={14} />
              {site.email}
            </a>
          </div>

          {site.footer.columns.map((column) => (
            <FooterColumn key={column.title} {...column} />
          ))}
        </div>

        <div className="site-footer__bottom">
          <div className="site-footer__legal">
            <p>{site.footer.legal}</p>
            <p>{site.footer.integrity}</p>
          </div>
          <div className="site-footer__license" aria-label="Licencia del contenido">
            CC BY-NC-ND 4.0
          </div>
        </div>
      </div>
    </footer>
  )
}
