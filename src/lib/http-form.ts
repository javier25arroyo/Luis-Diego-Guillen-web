import type { APIContext } from 'astro'

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

/**
 * @astrojs/cloudflare 13.x aún no soporta Astro.clientAddress (lanza al
 * leerlo, no al desestructurarlo — por eso el acceso va dentro del try).
 * remoteip es opcional para Turnstile; sin él, siteverify igual valida.
 */
export function getClientIp(ctx: APIContext): string | undefined {
  try {
    return ctx.clientAddress
  } catch {
    return undefined
  }
}
