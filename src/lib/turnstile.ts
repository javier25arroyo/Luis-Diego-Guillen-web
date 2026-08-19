const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

/**
 * Valida un token de Cloudflare Turnstile contra `siteverify` en el servidor.
 * Nunca confiar en un token sin pasar por aquí (el navegador no es de fiar).
 * Falla cerrado: cualquier error de red o de formato del token se trata como
 * verificación fallida.
 */
export async function verifyTurnstile(token: unknown, secret: string, remoteIp?: string): Promise<boolean> {
  if (typeof token !== 'string' || token.length === 0 || token.length > 2048) return false

  const body = new URLSearchParams({ secret, response: token })
  if (remoteIp) body.set('remoteip', remoteIp)

  try {
    const res = await fetch(SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) return false
    const data = (await res.json()) as { success?: boolean }
    return data.success === true
  } catch {
    return false
  }
}
