import type { MiddlewareHandler } from 'astro'

/**
 * Cache en el CDN para las páginas HTML renderizadas en servidor.
 *
 * `s-maxage=300` deja que el borde (Cloudflare) sirva la página durante 5 min sin
 * volver a invocar el Worker ni consultar WordPress, y `stale-while-revalidate`
 * sigue sirviendo la versión previa mientras revalida en segundo plano durante 1h
 * más. Así se protege el origen (WordPress en HostGator, el eslabón que satura
 * primero) y las publicaciones nuevas aparecen en unos ~5 min como máximo, sin
 * quedar retenidas indefinidamente por caché (evolución del criterio de BKL-06).
 *
 * Requisito de despliegue: el borde de Cloudflare NO cachea `text/html` por
 * defecto. Para que este `s-maxage` surta efecto hace falta una Cache Rule en la
 * zona (Cache eligibility = Eligible for cache, Edge TTL = respetar cabeceras de
 * origen). Sin ella cada visita invoca el Worker y consulta WordPress. Ver
 * DEPLOY_CLOUDFLARE.md §6.
 */
export const onRequest: MiddlewareHandler = async (_context, next) => {
  const response = await next()
  const contentType = response.headers.get('content-type') || ''
  if (response.status === 200 && contentType.includes('text/html') && !response.headers.has('cache-control')) {
    response.headers.set('cache-control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600')
  }
  return response
}
