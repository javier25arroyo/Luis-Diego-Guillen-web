import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { repository } from '../../cms'
import { verifyTurnstile } from '../../lib/turnstile'

export const prerender = false

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FROM_ADDRESS = 'formulario@luisdiegoguillen.com'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

/**
 * Recibe los formularios de contacto/comentarios del sitio (página de
 * Contáctenos y el widget "Dialogue con el autor" de artículos, podcasts y
 * publicaciones) y los envía por correo a la dirección del cliente
 * (`site.email`, configurable desde WordPress) vía el binding de Cloudflare
 * Email Sending. El `reply-to` queda en el visitante, así el cliente puede
 * responder directo desde su bandeja.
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

  if (!name || !email || !message || !consent || name.length > 200 || message.length > 5000 || !EMAIL_RE.test(email)) {
    return json({ ok: false, error: 'validation' }, 400)
  }

  // @astrojs/cloudflare 13.x aún no soporta Astro.clientAddress (lanza al
  // leerlo, no al desestructurarlo — por eso el acceso va dentro del try).
  // remoteip es opcional para Turnstile; sin él, siteverify igual valida.
  let remoteIp: string | undefined
  try {
    remoteIp = ctx.clientAddress
  } catch {
    remoteIp = undefined
  }

  const humanVerified = await verifyTurnstile(turnstileToken, env.TURNSTILE_SECRET, remoteIp)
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
  const text = `${metaRows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${message}`

  try {
    await env.EMAIL.send({
      to: site.email,
      from: { email: FROM_ADDRESS, name: 'Formulario web' },
      replyTo: { email, name },
      subject,
      html,
      text,
    })
  } catch (error) {
    console.error('Fallo al enviar correo de formulario:', error)
    return json({ ok: false, error: 'send' }, 502)
  }

  return json({ ok: true }, 200)
}
