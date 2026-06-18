import type { Article, Publication, Podcast, Multimedia, Review, PubCategory } from './types'

export interface ContentRepository {
  getArticles(): Promise<Article[]>
  getArticle(slug: string): Promise<Article | null>
  getPublications(cat?: PubCategory): Promise<Publication[]>
  getPublication(slug: string): Promise<Publication | null>
  getPodcasts(): Promise<Podcast[]>
  getPodcast(slug: string): Promise<Podcast | null>
  getMultimedia(): Promise<Multimedia[]>
  getMultimediaItem(slug: string): Promise<Multimedia | null>
  getReviews(): Promise<Review[]>
}
