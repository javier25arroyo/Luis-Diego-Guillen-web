import { env } from 'cloudflare:workers'

// El From va en el subdominio `cms` (servido por HostGator), no en la raíz
// del dominio: la raíz tiene SPF "-all" para Microsoft 365 (ver
// GUIA_CORTE_PRODUCCION.md) y un correo "From: @luisdiegoguillen.com"
// enviado desde el servidor de HostGator fallaría esa verificación.
const FROM_ADDRESS = 'formulario@cms.luisdiegoguillen.com'
const RELAY_URL = 'https://cms.luisdiegoguillen.com/wp-json/ldg/v1/relay-mail'

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

interface RelayMail {
  to: string
  fromName: string
  replyTo: { email: string; name: string }
  subject: string
  html: string
}

/** Envía un correo por el relay de WordPress (contact-relay.php). Lanza si falla. */
export async function sendRelayMail({ to, fromName, replyTo, subject, html }: RelayMail): Promise<void> {
  const response = await fetch(RELAY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Relay-Secret': env.CONTACT_RELAY_SECRET },
    body: JSON.stringify({
      to,
      from_email: FROM_ADDRESS,
      from_name: fromName,
      reply_to_email: replyTo.email,
      reply_to_name: replyTo.name,
      subject,
      html,
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`relay respondió ${response.status}`)
}
