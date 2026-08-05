import type { APIRoute } from 'astro'

// El proxy solo tiene sentido con un servidor detrás (Cloudflare Workers). En
// el build estático de GitHub Pages (DEPLOY_TARGET=pages) no hay adaptador ni
// funciones de servidor, así que esta ruta se pre-renderiza con cero páginas
// (queda excluida del sitio) en vez de fallar el build por falta de adaptador.
export const prerender = import.meta.env.PAGES

export async function getStaticPaths() {
  return []
}

const DEFAULT_CMS_ORIGIN = 'https://cms.luisdiegoguillen.com'

/**
 * Origen absoluto del CMS de WordPress. Se deriva de VITE_WORDPRESS_API_URL
 * cuando es absoluta; si no, usa WORDPRESS_CMS_ORIGIN o el valor por defecto.
 */
function cmsOrigin(): string {
  const api = import.meta.env.VITE_WORDPRESS_API_URL
  if (api && /^https?:\/\//i.test(api)) {
    try {
      return new URL(api).origin
    } catch {
      /* cae al siguiente candidato */
    }
  }
  const override = import.meta.env.WORDPRESS_CMS_ORIGIN as string | undefined
  return override || DEFAULT_CMS_ORIGIN
}

/**
 * Proxy de mismo origen para la REST API de WordPress.
 *
 * Reenvía `/wp-json/*` del frontend a `${CMS}/wp-json/*` en el servidor, de modo
 * que cualquier consulta desde el navegador viaja al mismo origen y NO necesita
 * CORS. El renderizado en servidor (SSR) consulta el CMS directamente con URL
 * absoluta; este proxy cubre además cualquier necesidad del lado del cliente.
 */
export const GET: APIRoute = async ({ params, request }) => {
  const path = params.path ?? ''
  const search = new URL(request.url).search
  const target = `${cmsOrigin()}/wp-json/${path}${search}`

  try {
    const upstream = await fetch(target, { headers: { Accept: 'application/json' } })
    const body = await upstream.arrayBuffer()
    const headers = new Headers()
    const contentType = upstream.headers.get('content-type')
    if (contentType) headers.set('content-type', contentType)
    // Cachea en el borde 5 min y sirve stale mientras revalida 1h, alineado con
    // src/middleware.ts para proteger a WordPress (HostGator) sin retener
    // publicaciones nuevas. Requiere la misma Cache Rule (ver DEPLOY_CLOUDFLARE.md
    // §6): el borde de Cloudflare no cachea estas respuestas por defecto.
    headers.set('cache-control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600')
    return new Response(body, { status: upstream.status, headers })
  } catch {
    return new Response(JSON.stringify({ error: 'No se pudo contactar el CMS de WordPress.' }), {
      status: 502,
      headers: { 'content-type': 'application/json' },
    })
  }
}
