import type { Article, Publication, Podcast, Multimedia, Review, PubCategory, SummaEntry, ResourceEntry } from './types'
import type { SiteContent } from './site-content'

export interface ContentRepository {
  getSiteContent(): Promise<SiteContent>
  getArticles(): Promise<Article[]>
  getArticle(slug: string): Promise<Article | null>
  getPublications(cat?: PubCategory): Promise<Publication[]>
  getPublication(slug: string): Promise<Publication | null>
  getPodcasts(): Promise<Podcast[]>
  getPodcast(slug: string): Promise<Podcast | null>
  getMultimedia(): Promise<Multimedia[]>
  getMultimediaItem(slug: string): Promise<Multimedia | null>
  getReviews(): Promise<Review[]>
  getSummaEntries(): Promise<SummaEntry[]>
  getSummaEntry(slug: string): Promise<SummaEntry | null>
  getResourceEntries(): Promise<ResourceEntry[]>
  getResourceEntry(slug: string): Promise<ResourceEntry | null>
}
