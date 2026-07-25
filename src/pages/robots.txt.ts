import type { APIRoute } from 'astro'
import { withBase } from '../lib/base'

export const prerender = true

export const GET: APIRoute = ({ site }) => {
  const origin = site?.origin ?? 'https://luisdiegoguillen.com'
  const sitemapUrl = `${origin}${withBase('/sitemap-index.xml')}`
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
