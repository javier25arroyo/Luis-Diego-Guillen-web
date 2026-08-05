/**
 * Prefija una ruta interna con el base path del sitio (`BASE_URL`, "/" en
 * Cloudflare — no-op en la práctica). Solo afecta rutas absolutas internas
 * (que empiezan con "/"); deja intactos enlaces externos, `mailto:`, anclas
 * y rutas ya relativas.
 */
export function withBase(path: string | undefined): string | undefined {
  if (!path || !path.startsWith('/')) return path
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  return `${base}${path}`
}
