import type { Publication, Review } from '../cms/types'
import { slugify } from './summa'

export interface ReviewGroup {
  // Sin slug: la obra reseñada no tiene ficha en el sitio.
  slug?: string
  title: string
  genre?: string
  cover?: string
  reviews: Review[]
}

/**
 * Agrupa las reseñas por obra conservando el orden de entrada (WordPress las
 * entrega de la más nueva a la más antigua): la última reseña encabeza su
 * libro, y su libro encabeza la página.
 *
 * El slug de la publicación es opcional en WordPress y suele quedar vacío; en
 * ese caso la obra se reconoce por su título («Obra reseñada», obligatorio).
 */
export function groupReviews(reviews: Review[], publications: Publication[]): ReviewGroup[] {
  const bySlug = new Map(publications.map((p) => [p.slug, p]))
  const byTitle = new Map(publications.map((p) => [slugify(p.title), p]))
  const groups = new Map<string, ReviewGroup>()

  for (const review of reviews) {
    const about = slugify(review.about)
    const pub = bySlug.get(review.pubSlug ?? '') ?? byTitle.get(about)
    const key = pub ? `pub:${pub.slug}` : `obra:${about || review.id}`
    let group = groups.get(key)
    if (!group) {
      group = pub
        ? { slug: pub.slug, title: pub.title, genre: pub.genre, cover: pub.cover, reviews: [] }
        : { title: review.about || review.title, reviews: [] }
      groups.set(key, group)
    }
    group.reviews.push(review)
  }
  return [...groups.values()]
}
