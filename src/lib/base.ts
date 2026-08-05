/**
 * Prefija una ruta interna con el base path del sitio.
 *
 * En Cloudflare (SSR) `BASE_URL` es "/", por lo que `withBase` no cambia nada
 * (no-op). En GitHub Pages a nivel de proyecto `BASE_URL` es
 * "/Luis-Diego-Guillen-web/", así que los enlaces internos se resuelven al
 * subpath correcto y la navegación no cae en 404.
 *
 * Solo afecta rutas absolutas internas (que empiezan con "/"). Deja intactos
 * enlaces externos, `mailto:`, anclas y rutas ya relativas.
 */
export function withBase(path: string | undefined): string | undefined {
  if (!path || !path.startsWith('/')) return path
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  return `${base}${path}`
}
