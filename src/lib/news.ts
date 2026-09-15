import type { Article, Multimedia, Podcast, Publication } from '../cms/types'
import type { NewsItem } from '../cms/site-content'

const dateFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

// "2026-06-08" -> "8 jun 2026"; cualquier otro valor (p. ej. solo el año de
// una publicación) se deja tal cual.
function formatDate(value: string): string {
  return /^\d{4}-\d{2}-\d{2}/.test(value) ? dateFormat.format(new Date(value.slice(0, 10))) : value
}

/**
 * Respaldo del carrusel "Últimas noticias" cuando el CMS no trae noticias
 * cargadas: en vez de ocultarlo (o inventar novedades), lo arma con lo último
 * publicado en el propio sitio, cada ítem enlazado a su página. Primero lo
 * fechado (artículos, podcasts, multimedia) del más reciente al más antiguo;
 * las publicaciones, que solo tienen año, completan al final.
 */
export function latestNews(
  content: { articles: Article[]; podcasts: Podcast[]; multimedia: Multimedia[]; publications: Publication[] },
  limit = 6,
): NewsItem[] {
  const dated = [
    ...content.articles.map((a) => ({ date: a.date, text: `Artículo: ${a.title}`, href: `/articulos/${a.slug}` })),
    ...content.podcasts.map((p) => ({ date: p.date, text: `Podcast: ${p.title}`, href: `/podcasts/${p.slug}` })),
    ...content.multimedia.map((m) => ({ date: m.date, text: `Multimedia: ${m.title}`, href: `/multimedia/${m.slug}` })),
  ].sort((a, b) => b.date.localeCompare(a.date))

  const books = content.publications.map((p) => ({
    date: p.year,
    text: `Publicación: ${p.title}`,
    href: `/publicaciones/${p.slug}`,
  }))

  return [...dated, ...books]
    .slice(0, limit)
    .map((n, i) => ({ id: `latest-${i}`, date: formatDate(n.date), text: n.text, href: n.href }))
}
