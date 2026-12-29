import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { repository } from '../../cms'
import { verifyTurnstile } from '../../lib/turnstile'
import { EMAIL_RE, json, getClientIp } from '../../lib/http-form'
import { escapeHtml, sendRelayMail } from '../../lib/relay-mail'

export const prerender = false

const MAIL_STYLE = 'font-family:sans-serif;font-size:14px;line-height:1.6;color:#1c1a17'

/**
 * Avisa al autor y confirma al suscriptor. La suscripción ya está guardada:
 * un correo fallido se registra, pero no impide el otro ni afecta la respuesta.
 */
async function sendSubscriptionMails(email: string): Promise<void> {
  const { email: authorEmail } = await repository.getSiteContent()

  const results = await Promise.allSettled([
    sendRelayMail({
      to: authorEmail,
      fromName: 'Formulario web',
      replyTo: { email, name: '' },
      subject: 'Nueva suscripción desde luisdiegoguillen.com',
      html: `<p style="${MAIL_STYLE}">Nueva persona suscrita: ${escapeHtml(email)}</p>`,
    }),
    sendRelayMail({
      to: email,
      fromName: 'Luis Diego Guillén',
      replyTo: { email: authorEmail, name: 'Luis Diego Guillén' },
      subject: 'Suscripción recibida — Luis Diego Guillén',
      html: `
        <div style="${MAIL_STYLE}">
          <p>Gracias por suscribirse a <a href="https://www.luisdiegoguillen.com">www.luisdiegoguillen.com</a>.</p>
          <p>Hemos registrado su correo para enviarle los nuevos artículos y publicaciones.</p>
          <p>Si usted no solicitó esta suscripción o desea darse de baja, responda a este mensaje y eliminaremos su correo de la lista.</p>
          <p>Luis Diego Guillén</p>
        </div>
      `,
    }),
  ])

  for (const result of results) {
    if (result.status === 'rejected') console.error('Fallo al enviar correo de suscripción:', result.reason)
  }
}

/**
 * Recibe el formulario de "Suscríbase" y guarda el correo en Cloudflare KV
 * (binding `SUBSCRIBERS`, ver wrangler.jsonc y DEPLOY_CLOUDFLARE.md §8).
 * Lista simple: clave = correo en minúsculas, valor = fecha ISO de alta.
 * Reenviar el mismo correo solo actualiza la fecha, no duplica, y no vuelve a
 * enviar correos: así nadie puede usar el formulario para llenar un buzón ajeno.
 *
 * Protegido con Cloudflare Turnstile: el token se valida contra `siteverify`
 * antes de tocar KV.
 */
export const POST: APIRoute = async (ctx) => {
  let form: FormData
  try {
    form = await ctx.request.formData()
  } catch {
    return json({ ok: false, error: 'bad_request' }, 400)
  }

  const email = String(form.get('email') ?? '')
    .trim()
    .toLowerCase()
  const turnstileToken = form.get('cf-turnstile-response')

  if (!email || email.length > 320 || !EMAIL_RE.test(email)) {
    return json({ ok: false, error: 'validation' }, 400)
  }

  const humanVerified = await verifyTurnstile(turnstileToken, env.TURNSTILE_SECRET, getClientIp(ctx))
  if (!humanVerified) {
    return json({ ok: false, error: 'turnstile' }, 400)
  }

  let isNew: boolean
  try {
    isNew = (await env.SUBSCRIBERS.get(email)) === null
    await env.SUBSCRIBERS.put(email, new Date().toISOString())
  } catch (error) {
    console.error('Fallo al guardar suscripción:', error)
    return json({ ok: false, error: 'save' }, 502)
  }

  if (isNew) {
    ctx.locals.cfContext.waitUntil(
      sendSubscriptionMails(email).catch((error) => console.error('Fallo al preparar correos de suscripción:', error)),
    )
  }

  return json({ ok: true }, 200)
}
