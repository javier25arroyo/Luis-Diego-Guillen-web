import type { MiddlewareHandler } from 'astro'

const CACHE_CONTROL = 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600'

/**
 * Cache en el borde de Cloudflare para las páginas HTML renderizadas en
 * servidor, vía la Cache API del propio Worker (`caches.default`) en vez de
 * depender de una Cache Rule del dashboard — esa Cache Rule solo se puede
 * configurar una vez el dominio esté en la zona de Cloudflare (BKL-09), y
 * hasta entonces cada visita re-renderiza y vuelve a golpear WordPress
 * (HostGator) sin protección. La Cache API funciona igual en `*.workers.dev`
 * hoy y en el dominio final después del corte.
 *
 * `s-maxage=300` (5 min) evita retener publicaciones nuevas indefinidamente
 * (criterio de BKL-06); `stale-while-revalidate` la revalida en segundo plano.
 */
export const onRequest: MiddlewareHandler = async (context, next) => {
  const { request, locals } = context
  // `caches` se tipa con el `CacheStorage` de lib.dom (sin `.default`) por un
  // conflicto de ambient types con worker-configuration.d.ts; en runtime de
  // Cloudflare Workers `.default` siempre existe.
  const cache = (caches as unknown as { default: Cache }).default
  const cacheable = request.method === 'GET'

  if (cacheable) {
    const cached = await cache.match(request)
    if (cached) return cached
  }

  const response = await next()
  const contentType = response.headers.get('content-type') || ''
  if (response.status === 200 && contentType.includes('text/html') && !response.headers.has('cache-control')) {
    response.headers.set('cache-control', CACHE_CONTROL)
  }

  if (cacheable && response.status === 200 && contentType.includes('text/html')) {
    locals.cfContext.waitUntil(cache.put(request, response.clone()))
  }

  return response
}
