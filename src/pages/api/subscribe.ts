import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { verifyTurnstile } from '../../lib/turnstile'

export const prerender = false

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

/**
 * Recibe el formulario de "Suscríbase" y guarda el correo en Cloudflare KV
 * (binding `SUBSCRIBERS`, ver wrangler.jsonc y DEPLOY_CLOUDFLARE.md §9).
 * Lista simple: clave = correo en minúsculas, valor = fecha ISO de alta.
 * Reenviar el mismo correo solo actualiza la fecha, no duplica.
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

  // @astrojs/cloudflare 13.x aún no soporta Astro.clientAddress (lanza al
  // leerlo, no al desestructurarlo — por eso el acceso va dentro del try).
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

  try {
    await env.SUBSCRIBERS.put(email, new Date().toISOString())
  } catch (error) {
    console.error('Fallo al guardar suscripción:', error)
    return json({ ok: false, error: 'send' }, 502)
  }

  return json({ ok: true }, 200)
}
