import { Breadcrumb } from '../components/Breadcrumb'
import { Eyebrow } from '../components/Eyebrow'

const Section = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <section className={`mx-auto ${className}`} style={{ maxWidth: 1200, paddingLeft: 24, paddingRight: 24 }}>{children}</section>
)

export function PoliticaPage() {
  return (
    <div>
      <Section className="pt-14 pb-6">
        <Breadcrumb items={[{ label: 'Inicio', to: '/' }, { label: 'Política del sitio' }]} />
      </Section>
      <Section className="pb-24 max-w-3xl">
        <Eyebrow className="mb-5">Marco editorial y legal</Eyebrow>
        <h1 className="display-l mb-8">Política del sitio</h1>
        <div className="prose">
          <h2>Licencia de contenido</h2>
          <p>Todo el contenido se publica bajo licencia <strong>Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0)</strong>. Queda prohibido el uso comercial, la modificación y la divulgación pseudocientífica o descontextualizada del material.</p>
          <h2>Integridad científica</h2>
          <p>Este sitio se compromete con la veracidad, la trazabilidad de las fuentes y la corrección de errores. La divulgación nunca sustituye a la evidencia: cuando algo es incierto, se dice.</p>
          <h2>Participación y convivencia</h2>
          <p>El diálogo crítico y el desacuerdo razonado son bienvenidos. No se permiten ataques personales, hostigamiento, lenguaje discriminatorio, desinformación maliciosa, spam ni conductas que deterioren el intercambio.</p>
          <h2>Privacidad</h2>
          <p>El tratamiento de datos se rige por los principios de legalidad, transparencia, minimización de datos, confidencialidad, seguridad y uso proporcional de la información.</p>
        </div>
      </Section>
    </div>
  )
}
