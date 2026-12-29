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
 * Conserva estrictamente el orden de entrada (el que da WordPress: campo «Orden»
 * y, a igual valor, de la última publicada a la más antigua) y solo junta bajo una portada las reseñas
 * CONSECUTIVAS de la misma obra. Un libro puede aparecer más de una vez: el
 * cliente pidió que su orden mande sobre la agrupación.
 *
 * El slug de la publicación es opcional en WordPress y suele quedar vacío; en
 * ese caso la obra se reconoce por su título («Obra reseñada», obligatorio).
 */
export function groupReviews(reviews: Review[], publications: Publication[]): ReviewGroup[] {
  const bySlug = new Map(publications.map((p) => [p.slug, p]))
  const byTitle = new Map(publications.map((p) => [slugify(p.title), p]))
  const groups: ReviewGroup[] = []
  let lastKey: string | undefined

  for (const review of reviews) {
    const about = slugify(review.about)
    const pub = bySlug.get(review.pubSlug ?? '') ?? byTitle.get(about)
    const key = pub ? `pub:${pub.slug}` : `obra:${about || review.id}`
    if (key !== lastKey) {
      groups.push(
        pub
          ? { slug: pub.slug, title: pub.title, genre: pub.genre, cover: pub.cover, reviews: [] }
          : { title: review.about || review.title, reviews: [] },
      )
      lastKey = key
    }
    groups[groups.length - 1].reviews.push(review)
  }
  return groups
}
