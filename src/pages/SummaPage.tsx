import { useNavigate } from 'react-router-dom'
import { Breadcrumb } from '../components/Breadcrumb'
import { Eyebrow } from '../components/Eyebrow'
import { Icon } from '../components/Icon'
import { Reveal } from '../components/Reveal'
import { SUMMA_AREAS } from '../data/constants'

const Section = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <section className={`mx-auto ${className}`} style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>{children}</section>
)

export function SummaPage() {
  const navigate = useNavigate()
  const entradas = SUMMA_AREAS.filter((s) => s.kind === 'entrada')
  const recursos = SUMMA_AREAS.filter((s) => s.kind === 'recurso')
  return (
    <div>
      <div className="bg-ink-block" style={{ color: 'var(--page)' }}>
        <Section className="pt-14 pb-20">
          <Breadcrumb items={[{ label: 'Inicio', to: '/' }, { label: 'Summa Scientiae' }]} />
          <div className="mt-10 max-w-3xl">
            <Eyebrow className="mb-5" style={{ color: 'var(--accent-soft)' }}>El proyecto</Eyebrow>
            <h1 className="font-display mb-6" style={{ fontSize: 'clamp(2.5rem,6vw,4.5rem)', lineHeight: 1.04, letterSpacing: '-0.025em', color: 'var(--page)' }}>
              Summa <em style={{ fontStyle: 'italic', color: 'var(--accent-soft)' }}>Scientiae</em>
            </h1>
            <p className="text-lg leading-relaxed" style={{ color: 'color-mix(in oklab, var(--page) 75%, transparent)' }}>
              Un proyecto de divulgación y alfabetización científica orientado a fortalecer la comprensión pública de la ciencia como forma de conocimiento, práctica social y herramienta para tomar decisiones informadas.
            </p>
          </div>
        </Section>
      </div>
      <Section className="py-16">
        <Eyebrow className="mb-8">Áreas de pensamiento</Eyebrow>
        <div className="grid md:grid-cols-2 gap-7">
          {entradas.map((s, i) => (
            <Reveal key={s.id} delay={i * 70}>
              <button className="card rounded-token p-8 text-left w-full group" onClick={() => navigate('/articulos')}>
                <span className="font-mono text-accent block mb-4" style={{ fontSize: 11 }}>0{i + 1} · Entrada</span>
                <h3 className="display-m mb-3 group-hover:text-accent" style={{ transition: 'color 200ms' }}>{s.title}</h3>
                <p className="text-ink-2 leading-relaxed">{s.desc}</p>
              </button>
            </Reveal>
          ))}
        </div>
      </Section>
      <div style={{ background: 'var(--surface)' }} className="border-y border-hair-soft">
        <Section className="py-16">
          <Eyebrow className="mb-8">Recursos y bibliotecas</Eyebrow>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recursos.map((s, i) => (
              <Reveal key={s.id} delay={i * 60}>
                <div className="border border-hair-soft rounded-token p-6 h-full bg-page">
                  <Icon name="book" size={22} className="text-accent mb-4" />
                  <h4 className="display-s mb-2" style={{ fontSize: '1.1rem' }}>{s.title}</h4>
                  <p className="text-ink-2 text-sm leading-relaxed">{s.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Section>
      </div>
    </div>
  )
}
