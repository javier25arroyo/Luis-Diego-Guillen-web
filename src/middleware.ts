import type { MiddlewareHandler } from 'astro'

/**
 * Cache en el CDN para las páginas HTML renderizadas en servidor.
 *
 * `s-maxage=60` permite que el CDN (Cloudflare) sirva la página desde el borde
 * durante 60s (rápido), y `stale-while-revalidate` la revalida en segundo
 * plano. Así las
 * publicaciones nuevas de WordPress aparecen en ~1 minuto, sin quedar retenidas
 * indefinidamente por caché (criterio de BKL-06).
 */
export const onRequest: MiddlewareHandler = async (_context, next) => {
  const response = await next()
  const contentType = response.headers.get('content-type') || ''
  if (response.status === 200 && contentType.includes('text/html') && !response.headers.has('cache-control')) {
    response.headers.set('cache-control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600')
  }
  return response
}
