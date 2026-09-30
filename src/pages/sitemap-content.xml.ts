import type { APIRoute } from 'astro'
import { repository } from '../cms'
import { SUMMA_CATEGORIES, RESOURCE_CATEGORIES } from '../data/constants'
import { withResourceCategory } from '../lib/resources'
import { withSummaCategory } from '../lib/summa'

// `@astrojs/sitemap` solo enumera rutas que Astro resuelve en build time
// (`getStaticPaths`/prerender). Articulos, publicaciones, podcasts y
// multimedia son rutas dinamicas 100% SSR (el sitio corre en `output:
// 'server'`), asi que sus paginas de detalle quedaban fuera de
// sitemap-index.xml por completo — cero contenido real indexable via
// sitemap. Este endpoint las enumera en runtime contra el CMS y se referencia
// aparte desde robots.txt (un `Sitemap:` extra es valido y lo soportan todos
// los motores de busqueda).
const ISO_DATE = /^\d{4}-\d{2}-\d{2}/

function urlEntry(origin: string, path: string, lastmod?: string): string {
  const loc = `${origin}${path}`
  const lastmodTag = lastmod && ISO_DATE.test(lastmod) ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ''
  return `  <url><loc>${loc}</loc>${lastmodTag}</url>`
}

export const GET: APIRoute = async ({ site }) => {
  const origin = site?.origin ?? 'https://www.luisdiegoguillen.com'

  const [articles, publications, podcasts, multimedia, summaEntries, resources] = await Promise.all([
    repository.getArticles(),
    repository.getPublications(),
    repository.getPodcasts(),
    repository.getMultimedia(),
    repository.getSummaEntries(),
    repository.getResourceEntries(),
  ])

  const entries = [
    ...articles.map((a) => urlEntry(origin, `/articulos/${a.slug}`, a.modified ?? a.date)),
    ...publications.map((p) => urlEntry(origin, `/publicaciones/${p.slug}`)),
    ...podcasts.map((p) => urlEntry(origin, `/podcasts/${p.slug}`, p.date)),
    ...multimedia.map((m) => urlEntry(origin, `/multimedia/${m.slug}`, m.date)),
    ...SUMMA_CATEGORIES.map((c) => urlEntry(origin, `/summa/${c.slug}`)),
    ...withSummaCategory(summaEntries).map((s) => urlEntry(origin, `/summa/${s.cat.slug}/${s.slug}`, s.modified ?? s.date)),
    ...RESOURCE_CATEGORIES.map((category) => urlEntry(origin, `/recursos/${category.slug}`)),
    ...withResourceCategory(resources).map((entry) => urlEntry(origin, `/recursos/${entry.cat.slug}/${entry.slug}`, entry.modified ?? entry.date)),
  ]

  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`

  return new Response(body, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600',
    },
  })
}
