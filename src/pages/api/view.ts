import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { json } from '../../lib/http-form'

export const prerender = false

const VIEW_URL = 'https://cms.luisdiegoguillen.com/wp-json/ldg/v1/view'

/**
 * Suma una lectura a un artículo, entrada de Summa o recurso en WordPress
 * (campo `reads`). Reutiliza el secreto del relay de correo. El navegador evita
 * repetir la visita en la misma sesión; aquí solo se valida el id.
 */
export const POST: APIRoute = async ({ request }) => {
  const body = (await request.json().catch(() => null)) as { id?: unknown } | null
  const id = Number(body?.id)
  if (!Number.isInteger(id) || id <= 0) return json({ ok: false, error: 'validation' }, 400)

  try {
    const res = await fetch(VIEW_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Relay-Secret': env.CONTACT_RELAY_SECRET },
      body: JSON.stringify({ id }),
    })
    return json({ ok: res.ok }, res.ok ? 200 : 502)
  } catch {
    return json({ ok: false, error: 'upstream' }, 502)
  }
}
