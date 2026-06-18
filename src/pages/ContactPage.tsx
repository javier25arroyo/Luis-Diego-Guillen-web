import { useState } from 'react'
import { Breadcrumb } from '../components/Breadcrumb'
import { Button } from '../components/Button'
import { Eyebrow } from '../components/Eyebrow'
import { Icon } from '../components/Icon'
import { SITE } from '../data/constants'

const Section = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <section className={`mx-auto ${className}`} style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>{children}</section>
)

export function ContactPage() {
  const [sent, setSent] = useState(false)
  return (
    <div>
      <Section className="pt-14 pb-6">
        <Breadcrumb items={[{ label: 'Inicio', to: '/' }, { label: 'Contáctenos' }]} />
      </Section>
      <Section className="pb-24 grid lg:grid-cols-[1fr_1.1fr] gap-14">
        <div>
          <Eyebrow className="mb-5">Conversemos</Eyebrow>
          <h1 className="display-l mb-6">Contáctenos</h1>
          <p className="lede measure mb-8">El diálogo crítico y el desacuerdo razonado son bienvenidos. Escriba para conversar, preguntar o proponer.</p>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 text-ink-2"><Icon name="mail" size={18} className="text-accent" /> {SITE.email}</div>
          </div>
          <div className="mt-10 p-6 bg-surface-2 rounded-token border border-hair-soft">
            <Eyebrow className="mb-3">Convivencia</Eyebrow>
            <p className="text-sm text-ink-2 leading-relaxed">No se permiten ataques personales, hostigamiento, lenguaje discriminatorio, desinformación maliciosa ni spam. Cuidamos el intercambio.</p>
          </div>
        </div>
        <div className="bg-surface border border-hair-soft rounded-token p-8 lg:p-10">
          {sent ? (
            <div className="py-16 text-center">
              <div className="text-accent font-display mb-3" style={{ fontSize: '1.8rem' }}>✓ Mensaje recibido</div>
              <p className="text-ink-2">Gracias por escribir. Recibirá una confirmación automática en su correo.</p>
            </div>
          ) : (
            <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); setSent(true) }}>
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className="font-mono text-muted block mb-2" style={{ fontSize: 11 }}>NOMBRE O SEUDÓNIMO</label>
                  <input className="field" required />
                </div>
                <div>
                  <label className="font-mono text-muted block mb-2" style={{ fontSize: 11 }}>CORREO ELECTRÓNICO</label>
                  <input className="field" type="email" required />
                </div>
              </div>
              <div>
                <label className="font-mono text-muted block mb-2" style={{ fontSize: 11 }}>MOTIVO DE CONTACTO</label>
                <select className="field">
                  <option>Comentario sobre un contenido</option>
                  <option>Pregunta al autor</option>
                  <option>Propuesta de colaboración</option>
                  <option>Prensa o medios</option>
                  <option>Otro</option>
                </select>
              </div>
              <div>
                <label className="font-mono text-muted block mb-2" style={{ fontSize: 11 }}>MENSAJE</label>
                <textarea className="field" rows={5} required />
              </div>
              <div className="flex items-center gap-3 p-4 rounded-token border border-hair" style={{ background: 'var(--page)' }}>
                <input type="checkbox" id="cap" required />
                <label htmlFor="cap" className="text-sm text-ink-2">No soy un robot <span className="font-mono text-muted">(CAPTCHA)</span></label>
              </div>
              <label className="flex items-start gap-2.5 text-sm text-ink-2">
                <input type="checkbox" required className="mt-1" /> Acepto la política de privacidad y el tratamiento de mis datos conforme a los principios de minimización y confidencialidad.
              </label>
              <label className="flex items-start gap-2.5 text-sm text-ink-2">
                <input type="checkbox" className="mt-1" /> Consiento recibir comunicaciones ocasionales (opcional).
              </label>
              <Button type="submit" icon="arrow" className="justify-center">Enviar mensaje</Button>
            </form>
          )}
        </div>
      </Section>
    </div>
  )
}
