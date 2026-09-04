import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { repository } from '../../cms'
import { verifyTurnstile } from '../../lib/turnstile'
import { EMAIL_RE, json, getClientIp } from '../../lib/http-form'

export const prerender = false

// El From va en el subdominio `cms` (servido por HostGator), no en la raíz
// del dominio: la raíz tiene SPF "-all" para Microsoft 365 (ver
// GUIA_CORTE_PRODUCCION.md) y un correo "From: @luisdiegoguillen.com"
// enviado desde el servidor de HostGator fallaría esa verificación.
const FROM_ADDRESS = 'formulario@cms.luisdiegoguillen.com'
const RELAY_URL = 'https://cms.luisdiegoguillen.com/wp-json/ldg/v1/relay-mail'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Recibe los formularios de contacto/comentarios del sitio (página de
 * Contáctenos y el widget "Dialogue con el autor" de artículos, podcasts y
 * publicaciones) y los envía por correo a la dirección del cliente
 * (`site.email`, configurable desde WordPress) vía un endpoint de relay en
 * el propio WordPress (wp-mail-relay en cms.luisdiegoguillen.com/HostGator).
 * Cloudflare Email Sending exige el plan Workers Paid para enviar desde un
 * dominio propio; este relay usa hosting que ya está pagado. El `reply-to`
 * queda en el visitante, así el cliente puede responder directo desde su
 * bandeja.
 *
 * Protegido con Cloudflare Turnstile: el token se valida contra `siteverify`
 * antes de tocar nada más.
 */
export const POST: APIRoute = async (ctx) => {
  let form: FormData
  try {
    form = await ctx.request.formData()
  } catch {
    return json({ ok: false, error: 'bad_request' }, 400)
  }

  const name = String(form.get('name') ?? '').trim()
  const email = String(form.get('email') ?? '').trim()
  const message = String(form.get('message') ?? '').trim()
  const reason = String(form.get('reason') ?? '').trim()
  const consent = form.get('consent') === 'on'
  const source = String(form.get('source') ?? 'contacto').trim() || 'contacto'
  const context = String(form.get('context') ?? '').trim()
  const turnstileToken = form.get('cf-turnstile-response')

  if (
    !name ||
    !email ||
    !message ||
    !consent ||
    name.length > 200 ||
    email.length > 320 ||
    message.length > 5000 ||
    context.length > 200 ||
    !EMAIL_RE.test(email)
  ) {
    return json({ ok: false, error: 'validation' }, 400)
  }

  const humanVerified = await verifyTurnstile(turnstileToken, env.TURNSTILE_SECRET, getClientIp(ctx))
  if (!humanVerified) {
    return json({ ok: false, error: 'turnstile' }, 400)
  }

  const site = await repository.getSiteContent()
  const subjectSource = source === 'conversacion' ? 'Diálogo' : 'Contacto'
  const subject = context ? `${subjectSource} — ${context}` : `${subjectSource} desde luisdiegoguillen.com`

  const metaRows = [
    ['Nombre', name],
    ['Correo', email],
    ...(reason ? [['Motivo', reason]] : []),
    ...(context ? [['Contenido', context]] : []),
  ]

  const html = `
    <table cellpadding="0" cellspacing="0" style="font-family:sans-serif;font-size:14px;color:#1c1a17">
      ${metaRows.map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0;color:#6d655a">${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`).join('')}
    </table>
    <p style="white-space:pre-wrap;margin-top:16px;font-family:sans-serif;font-size:14px;color:#1c1a17">${escapeHtml(message)}</p>
  `

  try {
    const relayResponse = await fetch(RELAY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Relay-Secret': env.CONTACT_RELAY_SECRET },
      body: JSON.stringify({
        to: site.email,
        from_email: FROM_ADDRESS,
        from_name: 'Formulario web',
        reply_to_email: email,
        reply_to_name: name,
        subject,
        html,
      }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!relayResponse.ok) {
      throw new Error(`relay respondió ${relayResponse.status}`)
    }
  } catch (error) {
    console.error('Fallo al enviar correo de formulario:', error)
    return json({ ok: false, error: 'send' }, 502)
  }

  return json({ ok: true }, 200)
}
