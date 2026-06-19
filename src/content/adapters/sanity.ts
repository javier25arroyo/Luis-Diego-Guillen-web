import { createClient } from '@sanity/client'
import type { Article, Publication, Podcast, Multimedia, Review, PubCategory } from '../types'
import type { ContentRepository } from '../repository'

const articleProjection = `
  _id as id,
  "slug": slug.current,
  category,
  title,
  date,
  readTime,
  reads,
  excerpt,
  tags
`

const publicationProjection = `
  _id as id,
  "slug": slug.current,
  cat,
  title,
  genre,
  year,
  pages,
  publisher,
  awards,
  backcover,
  review
`

const mediaProjection = `
  _id as id,
  "slug": slug.current,
  category,
  title,
  date,
  duration,
  plays,
  excerpt
`

const reviewProjection = `
  _id as id,
  title,
  source,
  date,
  about,
  url
`

export class SanityAdapter implements ContentRepository {
  private client = createClient({
    projectId: import.meta.env.VITE_SANITY_PROJECT_ID ?? '',
    dataset: import.meta.env.VITE_SANITY_DATASET ?? 'production',
    useCdn: true,
    apiVersion: '2024-01-01',
  })

  async getArticles(): Promise<Article[]> {
    return this.client.fetch<Article[]>(`*[_type == "article"] | order(date desc) { ${articleProjection} }`)
  }

  async getArticle(slug: string): Promise<Article | null> {
    return this.client.fetch<Article | null>(`*[_type == "article" && slug.current == $slug][0] { ${articleProjection} }`, { slug })
  }

  async getPublications(cat?: PubCategory): Promise<Publication[]> {
    if (cat) {
      return this.client.fetch<Publication[]>(
        `*[_type == "publication" && cat == $cat] | order(year desc) { ${publicationProjection} }`,
        { cat },
      )
    }

    return this.client.fetch<Publication[]>(
      `*[_type == "publication"] | order(year desc) { ${publicationProjection} }`,
    )
  }

  async getPublication(slug: string): Promise<Publication | null> {
    return this.client.fetch<Publication | null>(`*[_type == "publication" && slug.current == $slug][0] { ${publicationProjection} }`, { slug })
  }

  async getPodcasts(): Promise<Podcast[]> {
    return this.client.fetch<Podcast[]>(`*[_type == "podcast"] | order(date desc) { ${mediaProjection} }`)
  }

  async getPodcast(slug: string): Promise<Podcast | null> {
    return this.client.fetch<Podcast | null>(`*[_type == "podcast" && slug.current == $slug][0] { ${mediaProjection} }`, { slug })
  }

  async getMultimedia(): Promise<Multimedia[]> {
    return this.client.fetch<Multimedia[]>(`*[_type == "multimedia"] | order(date desc) { ${mediaProjection} }`)
  }

  async getMultimediaItem(slug: string): Promise<Multimedia | null> {
    return this.client.fetch<Multimedia | null>(`*[_type == "multimedia" && slug.current == $slug][0] { ${mediaProjection} }`, { slug })
  }

  async getReviews(): Promise<Review[]> {
    return this.client.fetch<Review[]>(`*[_type == "review"] | order(date desc) { ${reviewProjection} }`)
  }
}
