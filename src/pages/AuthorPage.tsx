import { useNavigate } from 'react-router-dom'
import { Breadcrumb } from '../components/Breadcrumb'
import { Button } from '../components/Button'
import { Eyebrow } from '../components/Eyebrow'
import { PH } from '../components/PH'
import { Reveal } from '../components/Reveal'
import { Signature } from '../components/Signature'
import { STATS } from '../data/constants'

const Section = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <section className={`mx-auto ${className}`} style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>{children}</section>
)

export function AuthorPage() {
  const navigate = useNavigate()
  return (
    <div>
      <Section className="pt-14 pb-6">
        <Breadcrumb items={[{ label: 'Inicio', to: '/' }, { label: 'El autor' }]} />
      </Section>
      <Section className="pb-16">
        <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-12 items-start">
          <Reveal>
            <div className="lg:sticky" style={{ top: 90 }}>
              <PH label="retrato del autor" ratio="3/4" className="mb-4" />
              <div className="grid grid-cols-2 gap-3">
                <PH label="en actividad" ratio="1/1" />
                <PH label="conferencia" ratio="1/1" />
              </div>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <Eyebrow className="mb-5">El autor</Eyebrow>
            <h1 className="display-l mb-6">Luis Diego Guillén</h1>
            <div className="prose">
              <p>Psicólogo, científico cognitivo y escritor. Su trabajo se sitúa en el cruce entre la <em>psicología del conocimiento</em>, la divulgación científica y la alfabetización cultural.</p>
              <p>A lo largo de su trayectoria ha defendido una idea madre: comprender la ciencia ayuda a comprender el mundo. No como una colección de datos, sino como una forma de pensar —crítica, rigurosa y abierta al asombro— capaz de distinguir el conocimiento confiable del prejuicio, la desinformación y el pensamiento mágico.</p>
              <p>Es el impulsor del proyecto <button onClick={() => navigate('/summa')} style={{ cursor: 'pointer', color: 'var(--accent)', textDecoration: 'none', borderBottom: '1px solid var(--accent)' }}>Summa Scientiae</button>, dedicado a fortalecer la comprensión pública de la ciencia como práctica social y herramienta para tomar decisiones informadas.</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-px mt-12 rounded-token overflow-hidden" style={{ background: 'var(--hairline)' }}>
              {STATS.map((s) => (
                <div key={s.label} className="bg-surface p-6 text-center">
                  <div className="font-display text-accent" style={{ fontSize: '2.2rem', lineHeight: 1 }}>{s.value}</div>
                  <div className="font-mono text-muted mt-2" style={{ fontSize: 10 }}>{s.label}</div>
                </div>
              ))}
            </div>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button icon="arrow" onClick={() => navigate('/articulos')}>Leer sus artículos</Button>
              <Button variant="ghost" icon="arrow" onClick={() => navigate('/publicaciones')}>Ver publicaciones</Button>
           </div>
         </Reveal>
       </div>
     </Section>

      <Section className="pb-20">
        <div className="flex justify-end">
          <div className="text-right">
            <div className="font-mono text-muted mb-2" style={{ fontSize: 10, letterSpacing: '0.12em' }}>FIRMADO EN EL MOMENTO</div>
            <Signature
              className="ml-auto"
              style={{ maxWidth: 240, color: 'var(--accent)' }}
              duration={2.8}
              delay={0.2}
            />
            <div className="font-display mt-2" style={{ fontSize: '0.95rem', color: 'var(--ink-2)' }}>Luis Diego Guillén</div>
         </div>
       </div>
     </Section>
   </div>
  )
}
