import { useNavigate } from 'react-router-dom'
import { Eyebrow } from './Eyebrow'
import { PH } from './PH'

export function AuthorBox() {
  const navigate = useNavigate()
  return (
    <div className="bg-surface border border-hair-soft rounded-token p-7 flex gap-6 items-start">
      <PH label="retrato" ratio="1/1" className="shrink-0" style={{ width: 92 }} />
      <div>
        <Eyebrow className="mb-2">Acerca del autor</Eyebrow>
        <h4 className="display-s mb-2">Luis Diego Guillén</h4>
        <p className="text-ink-2 text-sm leading-relaxed mb-3">Psicólogo, científico cognitivo y escritor. Su trabajo se centra en la alfabetización científica, la psicología del conocimiento y la divulgación de la ciencia.</p>
        <button className="btn-link link-draw" onClick={() => navigate('/autor')}>Conocer al autor →</button>
      </div>
    </div>
  )
}
