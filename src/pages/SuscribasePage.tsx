import { useState } from 'react'
import { Breadcrumb } from '../components/Breadcrumb'
import { Button } from '../components/Button'
import { Eyebrow } from '../components/Eyebrow'

const Section = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <section className={`mx-auto ${className}`} style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>{children}</section>
)

export function SuscribasePage() {
  const [sent, setSent] = useState(false)
  return (
    <div>
      <Section className="pt-14 pb-6">
        <Breadcrumb items={[{ label: 'Inicio', to: '/' }, { label: 'Suscríbase' }]} />
      </Section>
      <Section className="pb-24 max-w-3xl">
        <Eyebrow className="mb-5">Boletín</Eyebrow>
        <h1 className="display-l mb-8">Suscríbase</h1>
        <div className="prose">
          <p>Reciba cada nuevo artículo, episodio y publicación directamente en su correo. Sin ruido y sin uso comercial de sus datos.</p>
          {sent ? (
            <div className="font-mono text-accent not-prose">✓ Suscripción recibida. Revise su correo para confirmar.</div>
          ) : (
            <form className="not-prose flex flex-wrap gap-3 mt-6" onSubmit={(e) => { e.preventDefault(); setSent(true) }} style={{ maxWidth: 460 }}>
              <input className="field flex-1" type="email" placeholder="Su correo electrónico" required style={{ minWidth: 220 }} />
              <Button type="submit">Suscribirme</Button>
            </form>
          )}
        </div>
      </Section>
    </div>
  )
}
