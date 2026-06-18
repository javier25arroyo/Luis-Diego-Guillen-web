import { useState } from 'react'
import { Button } from './Button'
import { Eyebrow } from './Eyebrow'

export function ConversationForm() {
  const [sent, setSent] = useState(false)
  return (
    <div className="bg-surface-2 rounded-token p-8 border border-hair-soft">
      <Eyebrow className="mb-3">Conversemos</Eyebrow>
      <h4 className="display-m mb-2">Dialogue con el autor</h4>
      <p className="text-ink-2 text-sm mb-6 measure">El desacuerdo razonado es bienvenido. Comparta su lectura, su pregunta o su crítica.</p>
      {sent ? (
        <div className="font-mono text-sm text-accent py-4">✓ Recibido. Gracias por escribir — recibirá una confirmación por correo.</div>
      ) : (
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); setSent(true) }}>
          <div className="grid sm:grid-cols-2 gap-4">
            <input className="field" placeholder="Nombre o seudónimo" required />
            <input className="field" type="email" placeholder="Correo electrónico" required />
          </div>
          <textarea className="field" rows={3} placeholder="Su mensaje" required />
          <div className="flex items-center justify-between flex-wrap gap-3">
            <label className="flex items-center gap-2 text-sm text-ink-2">
              <input type="checkbox" required /> Acepto la política de privacidad
            </label>
            <Button type="submit" icon="arrow">Enviar</Button>
          </div>
        </form>
      )}
    </div>
  )
}
