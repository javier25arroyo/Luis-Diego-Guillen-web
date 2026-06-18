import { createClient } from '@sanity/client'
import type { Article, Publication, Podcast, Multimedia, Review, PubCategory } from '../types'
import type { ContentRepository } from '../repository'

export class SanityAdapter implements ContentRepository {
  private client = createClient({
    projectId: import.meta.env.VITE_SANITY_PROJECT_ID ?? '',
    dataset: import.meta.env.VITE_SANITY_DATASET ?? 'production',
    useCdn: true,
    apiVersion: '2024-01-01',
  })

  async getArticles(): Promise<Article[]> {
    return this.client.fetch<Article[]>(`*[_type == "article"] | order(date desc)`)
  }

  async getArticle(slug: string): Promise<Article | null> {
    return this.client.fetch<Article | null>(`*[_type == "article" && slug.current == $slug][0]`, { slug })
  }

  async getPublications(cat?: PubCategory): Promise<Publication[]> {
    const filter = cat ? ` && cat == "${cat}"` : ''
    return this.client.fetch<Publication[]>(`*[_type == "publication"${filter}] | order(year desc)`)
  }

  async getPublication(slug: string): Promise<Publication | null> {
    return this.client.fetch<Publication | null>(`*[_type == "publication" && slug.current == $slug][0]`, { slug })
  }

  async getPodcasts(): Promise<Podcast[]> {
    return this.client.fetch<Podcast[]>(`*[_type == "podcast"] | order(date desc)`)
  }

  async getPodcast(slug: string): Promise<Podcast | null> {
    return this.client.fetch<Podcast | null>(`*[_type == "podcast" && slug.current == $slug][0]`, { slug })
  }

  async getMultimedia(): Promise<Multimedia[]> {
    return this.client.fetch<Multimedia[]>(`*[_type == "multimedia"] | order(date desc)`)
  }

  async getMultimediaItem(slug: string): Promise<Multimedia | null> {
    return this.client.fetch<Multimedia | null>(`*[_type == "multimedia" && slug.current == $slug][0]`, { slug })
  }

  async getReviews(): Promise<Review[]> {
    return this.client.fetch<Review[]>(`*[_type == "review"] | order(date desc)`)
  }
}
