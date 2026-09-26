import type { APIRoute } from 'astro'
import { repository } from '../cms'
import { buildRss } from '../lib/rss'
import { withSummaCategory } from '../lib/summa'

// Canal con todo lo publicado en el sitio (artículos, Summa, podcasts y
// multimedia). Sirve a lectores de feeds y agregadores, y es otra vía para
// que los buscadores descubran cada pieza nueva el mismo día.
export const GET: APIRoute = async ({ site }) => {
  const origin = site?.origin ?? 'https://www.luisdiegoguillen.com'

  const [articles, summaEntries, podcasts, multimedia, siteContent] = await Promise.all([
    repository.getArticles(),
    repository.getSummaEntries(),
    repository.getPodcasts(),
    repository.getMultimedia(),
    repository.getSiteContent(),
  ])

  const body = buildRss({ origin, title: siteContent.siteName, description: siteContent.tagline }, [
    ...articles.map((a) => ({ title: a.title, path: `/articulos/${a.slug}`, date: a.date, description: a.excerpt })),
    ...withSummaCategory(summaEntries).map((s) => ({
      title: s.title,
      path: `/summa/${s.cat.slug}/${s.slug}`,
      date: s.date,
      description: s.excerpt,
    })),
    ...podcasts.map((p) => ({ title: p.title, path: `/podcasts/${p.slug}`, date: p.date, description: p.excerpt })),
    ...multimedia.map((m) => ({ title: m.title, path: `/multimedia/${m.slug}`, date: m.date, description: m.excerpt })),
  ])

  return new Response(body, {
    headers: {
      'content-type': 'application/rss+xml; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600',
    },
  })
}
