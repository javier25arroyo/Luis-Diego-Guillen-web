import type { Article, Multimedia, Podcast, PubCategory, Publication, Review } from '../types'
import type { ContentRepository } from '../repository'
import {
  mapWordPressArticle,
  mapWordPressMediaItem,
  mapWordPressPublication,
  mapWordPressReview,
} from './wordpress.mappers'
import type {
  WordPressArticleAcf,
  WordPressMediaAcf,
  WordPressPost,
  WordPressPublicationAcf,
  WordPressReviewAcf,
} from './wordpress.types'

type Mapper<TPost, TResult> = (post: TPost) => TResult

const DEFAULT_PER_PAGE = 100

export class WordPressAdapter implements ContentRepository {
  private baseUrl: string

  constructor(baseUrl = import.meta.env.VITE_WORDPRESS_API_URL ?? '') {
    this.baseUrl = baseUrl.replace(/\/$/, '')
  }

  async getArticles(): Promise<Article[]> {
    return this.getCollection<WordPressPost<WordPressArticleAcf>, Article>('articulo', mapWordPressArticle)
  }

  async getArticle(slug: string): Promise<Article | null> {
    return this.getSingle<WordPressPost<WordPressArticleAcf>, Article>('articulo', slug, mapWordPressArticle)
  }

  async getPublications(cat?: PubCategory): Promise<Publication[]> {
    const publications = await this.getCollection<WordPressPost<WordPressPublicationAcf>, Publication>(
      'publicacion',
      mapWordPressPublication,
    )
    return cat ? publications.filter((publication) => publication.cat === cat) : publications
  }

  async getPublication(slug: string): Promise<Publication | null> {
    return this.getSingle<WordPressPost<WordPressPublicationAcf>, Publication>(
      'publicacion',
      slug,
      mapWordPressPublication,
    )
  }

  async getPodcasts(): Promise<Podcast[]> {
    return this.getCollection<WordPressPost<WordPressMediaAcf>, Podcast>('podcast', mapWordPressMediaItem)
  }

  async getPodcast(slug: string): Promise<Podcast | null> {
    return this.getSingle<WordPressPost<WordPressMediaAcf>, Podcast>('podcast', slug, mapWordPressMediaItem)
  }

  async getMultimedia(): Promise<Multimedia[]> {
    return this.getCollection<WordPressPost<WordPressMediaAcf>, Multimedia>('multimedia', mapWordPressMediaItem)
  }

  async getMultimediaItem(slug: string): Promise<Multimedia | null> {
    return this.getSingle<WordPressPost<WordPressMediaAcf>, Multimedia>('multimedia', slug, mapWordPressMediaItem)
  }

  async getReviews(): Promise<Review[]> {
    return this.getCollection<WordPressPost<WordPressReviewAcf>, Review>('resena', mapWordPressReview)
  }

  private async getCollection<TPost, TResult>(postType: string, mapper: Mapper<TPost, TResult>): Promise<TResult[]> {
    if (!this.baseUrl) return []

    try {
      const posts = await this.request<TPost[]>(`${postType}?_embed=1&per_page=${DEFAULT_PER_PAGE}`)
      return posts.map(mapper)
    } catch {
      return []
    }
  }

  private async getSingle<TPost, TResult>(
    postType: string,
    slug: string,
    mapper: Mapper<TPost, TResult>,
  ): Promise<TResult | null> {
    if (!this.baseUrl) return null

    try {
      const posts = await this.request<TPost[]>(
        `${postType}?_embed=1&slug=${encodeURIComponent(slug)}&per_page=1`,
      )
      return posts[0] ? mapper(posts[0]) : null
    } catch {
      return null
    }
  }

  private async request<T>(path: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}/${path}`, {
      headers: { Accept: 'application/json' },
    })

    if (!response.ok) {
      throw new Error(`WordPress request failed with status ${response.status}`)
    }

    return response.json() as Promise<T>
  }
}
