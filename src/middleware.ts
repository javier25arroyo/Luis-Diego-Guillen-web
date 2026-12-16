import type { MiddlewareHandler } from 'astro'
import { repository } from './cms'

/**
 * La Cache API del Worker ignora `stale-while-revalidate`: con `s-maxage=300`
 * cada copia moría a los 5 min y, con el poco tráfico del sitio, casi toda
 * visita encontraba el caché vacío y esperaba a WordPress (RUM de Cloudflare,
 * dic. 2026: TTFB p75 ≈ 2 s). Ahora la copia se guarda 7 días y la frescura
 * se decide aquí con `x-rendered-at`: pasados FRESH_MS se sirve igual y se
 * re-renderiza en segundo plano. Una edición en WordPress se ve tras 5 min
 * más una visita, como antes.
 */
export const CACHE_CONTROL = 'public, max-age=0, s-maxage=604800'
const FRESH_MS = 300_000

/** true si la copia guardada tiene menos de FRESH_MS. Sin marca: vieja. */
export function isFresh(cached: Response, now = Date.now()): boolean {
  return now - Number(cached.headers.get('x-rendered-at')) < FRESH_MS
}

/**
 * El navegador no guarda copias del HTML propio: siempre lo vuelve a pedir.
 * El HTML apunta a `/_astro/*.css|js` con hash y cada deploy borra los del
 * build anterior; una copia vieja (el ClientRouter pide las páginas con
 * `fetch()`, que acepta stale-while-revalidate) salía sin estilos. Pasó con
 * «Gérmenes al ajillo» el 28-09-2026. La Cache API del Worker lo sigue
 * guardando con `CACHE_CONTROL`; solo cambia lo que ve el navegador.
 */
export function forBrowser(response: Response): Response {
  const isHtml = (response.headers.get('content-type') || '').includes('text/html')
  if (!isHtml || response.headers.get('cache-control') !== CACHE_CONTROL) return response
  // Las respuestas de `cache.match()` traen headers inmutables: se copia.
  const copy = new Response(response.body, response)
  copy.headers.set('cache-control', 'no-cache')
  return copy
}

/**
 * Prefijos de spam inyectado en el WordPress anterior (obituarios, mugshots,
 * directorios falsos) que Google todavía tiene indexados. La página ya
 * responde 404 real, pero 410 (Gone) es una señal más fuerte de "no va a
 * volver" y acelera que Google lo saque del índice — ver estudio de Search
 * Console de sept. 2026.
 */
const DEAD_SPAM_PREFIXES = /^\/(NjjwNR|HjJ|ADWZu|x6646|4w2x7l)(\/|$)/

// El WordPress anterior publicaba los ensayos en la raíz (`/<slug>/`) y Google
// todavía los tiene indexados. Cuando el cliente republica uno como artículo
// con el mismo slug, la URL vieja pasa sola a 301 → /articulos/<slug>, sin
// agregarla a mano en LEGACY_REDIRECTS (astro.config.mjs). Solo se consulta
// cuando la ruta ya dio 404, así que no toca a /autor, /contacto, etc.
const ROOT_SLUG = /^\/([a-z0-9-]+)\/?$/

export async function legacyArticleRedirect(url: string): Promise<Response | null> {
  const { origin, pathname } = new URL(url)
  const slug = ROOT_SLUG.exec(pathname)?.[1]
  if (!slug) return null
  // Si WordPress falla, se queda el 404: peor sería convertirlo en 500.
  const article = await repository.getArticle(slug).catch(() => null)
  return article ? Response.redirect(`${origin}/articulos/${slug}`, 301) : null
}

// CSP con 'unsafe-inline' en script-src: el sitio tiene varios <script is:inline>
// (tema, stub de Turnstile, Clarity) sin nonce. Sigue bloqueando object-src,
// base-uri y frame-ancestors, que es donde está la mayoría del valor real de
// una CSP para este sitio.
// ponytail: CSP con 'unsafe-inline', subir a nonce por request si hace falta
// pasar el audit csp-xss de Lighthouse.
export const CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com https://*.clarity.ms",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: https:",
  "connect-src 'self' https://cms.luisdiegoguillen.com https://*.clarity.ms https://c.bing.com https://cloudflareinsights.com",
  // Reproductor de podcasts y multimedia (src/lib/player.ts): YouTube, Spotify
  // y el plugin de video de Facebook; sin estos orígenes la CSP lo bloquea.
  "frame-src https://challenges.cloudflare.com https://www.youtube.com https://www.youtube-nocookie.com https://open.spotify.com https://www.facebook.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
  "form-action 'self'",
].join('; ')

const SECURITY_HEADERS: [string, string][] = [
  ['X-Content-Type-Options', 'nosniff'],
  ['X-Frame-Options', 'SAMEORIGIN'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=()'],
  ['Content-Security-Policy', CSP_DIRECTIVES],
]

// Aplica los security headers a cualquier respuesta HTML sin importar el
// status: una 404/410 sin CSP/X-Frame-Options es tan "clickjackeable" como
// una 200. El cacheo en el borde (Cache API) sigue gateado a 200 aparte de
// esto — un error no se cachea, solo se le ponen los headers.
function applySecurityHeaders(headers: Headers): void {
  for (const [name, value] of SECURITY_HEADERS) {
    if (!headers.has(name)) headers.set(name, value)
  }
}

/**
 * Colapsa renders concurrentes de la misma URL en una sola ejecución de
 * `next()` dentro de este isolate. Sin esto, una ráfaga de visitantes que
 * llega justo cuando el caché de borde expira (cada 5 min) falla el `match`
 * al mismo tiempo y todos vuelven a golpear WordPress a la vez (cache
 * stampede) — el propio caché no alcanza a protegerlos entre sí. Vive en
 * memoria del isolate, se autolimpia por request; no es coordinación global
 * entre isolates, pero cubre el caso real (ráfaga contra el mismo PoP).
 */
interface RenderedResponse {
  body: ArrayBuffer
  status: number
  statusText: string
  headers: Headers
}

const inFlight = new Map<string, Promise<RenderedResponse>>()

/**
 * Cache en el borde de Cloudflare para las páginas HTML renderizadas en
 * servidor, vía la Cache API del propio Worker (`caches.default`) en vez de
 * depender de una Cache Rule del dashboard — esa Cache Rule solo se puede
 * configurar una vez el dominio esté en la zona de Cloudflare (BKL-09), y
 * hasta entonces cada visita re-renderiza y vuelve a golpear WordPress
 * (HostGator) sin protección. La Cache API funciona igual en `*.workers.dev`
 * hoy y en el dominio final después del corte.
 *
 * La frescura de 5 min (FRESH_MS) evita retener publicaciones nuevas
 * (criterio de BKL-06); pasado ese tiempo la copia se renueva en segundo plano.
 */
export const onRequest: MiddlewareHandler = async (context, next) => {
  const { request, locals } = context
  // `caches` se tipa con el `CacheStorage` de lib.dom (sin `.default`) por un
  // conflicto de ambient types con worker-configuration.d.ts; en runtime de
  // Cloudflare Workers `.default` siempre existe.
  const cache = (caches as unknown as { default: Cache }).default

  if (request.method !== 'GET') return next()

  if (DEAD_SPAM_PREFIXES.test(new URL(request.url).pathname)) {
    const response = await next()
    const finalResponse =
      response.status === 404
        ? new Response(response.body, { status: 410, statusText: 'Gone', headers: response.headers })
        : response
    if ((finalResponse.headers.get('content-type') || '').includes('text/html')) {
      applySecurityHeaders(finalResponse.headers)
    }
    return finalResponse
  }

  // En `astro dev` no se cachea: miniflare sirve la copia guardada hasta 1 h
  // (stale-while-revalidate) y una edición no se vería al recargar.
  const useCache = !import.meta.env.DEV
  // La clave lleva el build: tras un deploy no se sirve HTML guardado por el
  // anterior, que apunta a `/_astro/*` ya borrados (ver forBrowser).
  const cacheKey = new URL(request.url)
  cacheKey.searchParams.set('__build', __BUILD_ID__)
  const key = request.url

  // Render deduplicado por URL (ver inFlight) que deja la copia en caché. Lo
  // usan la petición que no encuentra copia y el refresco en segundo plano.
  const render = (): Promise<RenderedResponse> => {
    const existing = inFlight.get(key)
    if (existing) return existing
    const pending = (async (): Promise<RenderedResponse> => {
      const response = await next()
      const contentType = response.headers.get('content-type') || ''
      const isHtml = contentType.includes('text/html')
      if (isHtml) {
        applySecurityHeaders(response.headers)
      }
      if (response.status === 200 && isHtml) {
        if (!response.headers.has('cache-control')) {
          response.headers.set('cache-control', CACHE_CONTROL)
        }
      }
      // Bufferiza el cuerpo una sola vez: varias peticiones concurrentes van a
      // construir su propio Response a partir de este mismo ArrayBuffer más
      // abajo, y un stream de Response solo se puede leer/clonar una vez —
      // clonarlo por cada esperador corre el riesgo de que el dueño ya haya
      // empezado a transmitirlo cuando otro intenta clonarlo ("body already
      // used"), que es exactamente lo que causaba 500s bajo carga real.
      const body = await response.arrayBuffer()
      if (useCache && response.status === 200 && isHtml) {
        response.headers.set('x-rendered-at', String(Date.now()))
        locals.cfContext.waitUntil(
          cache.put(cacheKey.href, new Response(body, { status: response.status, headers: response.headers })),
        )
      }
      return { body, status: response.status, statusText: response.statusText, headers: response.headers }
    })()
    inFlight.set(key, pending)
    pending.finally(() => inFlight.delete(key)).catch(() => {})
    return pending
  }

  const cached = useCache ? await cache.match(cacheKey.href) : undefined
  if (cached) {
    // Vieja: se sirve igual y se renueva sin hacer esperar a nadie. Si
    // WordPress falla, la copia anterior sigue en caché.
    if (!isFresh(cached)) locals.cfContext.waitUntil(render().catch(() => {}))
    return forBrowser(cached)
  }

  const rendered = await render()
  if (rendered.status === 404) {
    const redirect = await legacyArticleRedirect(request.url)
    if (redirect) return redirect
  }
  return forBrowser(
    new Response(rendered.body, {
      status: rendered.status,
      statusText: rendered.statusText,
      headers: rendered.headers,
    }),
  )
}
