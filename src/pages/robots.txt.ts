import type { APIRoute } from 'astro'
import { withBase } from '../lib/base'

export const prerender = true

export const GET: APIRoute = ({ site }) => {
  const origin = site?.origin ?? 'https://luisdiegoguillen.com'
  const sitemapUrl = `${origin}${withBase('/sitemap-index.xml')}`
  // sitemap-content.xml cubre articulos/publicaciones/podcasts/multimedia:
  // rutas SSR que `@astrojs/sitemap` no puede enumerar en build time (ver
  // comentario en src/pages/sitemap-content.xml.ts). Varias lineas `Sitemap:`
  // son validas segun la spec y las soportan todos los motores.
  const sitemapContentUrl = `${origin}${withBase('/sitemap-content.xml')}`
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\nSitemap: ${sitemapContentUrl}\n`
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
