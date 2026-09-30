import type { Article, Multimedia, Podcast, PubCategory, Publication, Review, SummaEntry, ResourceEntry } from '../types'
import type { ContentRepository } from '../repository'
import { DEFAULT_SITE_CONTENT, type SiteContent } from '../site-content'
import {
  mapWordPressArticle,
  mapWordPressMediaItem,
  mapWordPressPublication,
  mapWordPressSiteContent,
  mapWordPressReview,
} from './wordpress.mappers'
import type {
  WordPressArticleAcf,
  WordPressMediaAcf,
  WordPressPost,
  WordPressPublicationAcf,
  WordPressSiteContentAcf,
  WordPressReviewAcf,
} from './wordpress.types'

type Mapper<TPost, TResult> = (post: TPost) => TResult

const DEFAULT_PER_PAGE = 100
const SITE_PAGES = ['ajustes-del-sitio', 'configuracion-del-sitio', 'site-settings']

/**
 * Resuelve la URL base de la REST API para el renderizado en servidor.
 *
 * - Absoluta (`https://cms.../wp-json/wp/v2`): se usa tal cual (recomendado, va
 *   directo al CMS).
 * - Relativa (`/wp-json/wp/v2`): en SSR no hay origen implícito, así que se
 *   resuelve contra el origen del sitio para pasar por el proxy de mismo origen
 *   (`src/pages/wp-json/[...path].ts`). El origen se toma de WORDPRESS_SITE_ORIGIN;
 *   en local cae a http://localhost:4321.
 */
export function resolveBaseUrl(raw: string): string {
  const base = raw.replace(/\/$/, '')
  if (!base || /^https?:\/\//i.test(base)) return base

  const origin = (import.meta.env.WORDPRESS_SITE_ORIGIN as string | undefined) || 'http://localhost:4321'

  const path = base.startsWith('/') ? base : `/${base}`
  return `${origin.replace(/\/$/, '')}${path}`
}

export class WordPressAdapter implements ContentRepository {
  private baseUrl: string

  constructor(baseUrl = import.meta.env.VITE_WORDPRESS_API_URL ?? '') {
    this.baseUrl = resolveBaseUrl(baseUrl)
  }

  async getSiteContent(): Promise<SiteContent> {
    if (!this.baseUrl) return DEFAULT_SITE_CONTENT

    for (const slug of SITE_PAGES) {
      try {
        const posts = await this.request<WordPressPost<WordPressSiteContentAcf>[]>(
          `pages?_embed=1&slug=${encodeURIComponent(slug)}&per_page=1`,
        )
        if (posts[0]) return mapWordPressSiteContent(posts[0])
      } catch {
        // Try the next candidate slug.
      }
    }

    return DEFAULT_SITE_CONTENT
  }

  async getArticles(): Promise<Article[]> {
    return this.getCollection<WordPressPost<WordPressArticleAcf>, Article>('articulo', mapWordPressArticle)
  }

  async getArticle(slug: string): Promise<Article | null> {
    return this.getSingle<WordPressPost<WordPressArticleAcf>, Article>('articulo', slug, mapWordPressArticle)
  }

  // Publicaciones y reseñas son "estrictas": si WordPress no responde LANZAN en
  // vez de devolver vacío, para que el repositorio (src/cms/index.ts) distinga
  // "WP caído" (usa el respaldo del código) de "WP sin esa entrada" (no la
  // resucita). El resto de tipos sigue degradando a vacío.
  async getPublications(cat?: PubCategory): Promise<Publication[]> {
    const publications = await this.getCollection<WordPressPost<WordPressPublicationAcf>, Publication>(
      'publicacion',
      mapWordPressPublication,
      { strict: true },
    )
    return cat ? publications.filter((publication) => publication.cat === cat) : publications
  }

  async getPublication(slug: string): Promise<Publication | null> {
    return this.getSingle<WordPressPost<WordPressPublicationAcf>, Publication>(
      'publicacion',
      slug,
      mapWordPressPublication,
      { strict: true },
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
    return this.getCollection<WordPressPost<WordPressReviewAcf>, Review>('resena', mapWordPressReview, { strict: true })
  }

  async getSummaEntries(): Promise<SummaEntry[]> {
    return this.getCollection<WordPressPost<WordPressArticleAcf>, SummaEntry>('summa', mapWordPressArticle)
  }

  async getResourceEntries(): Promise<ResourceEntry[]> {
    return this.getCollection<WordPressPost<WordPressArticleAcf>, ResourceEntry>('recurso', mapWordPressArticle, { paginate: true })
  }

  async getResourceEntry(slug: string): Promise<ResourceEntry | null> {
    return this.getSingle<WordPressPost<WordPressArticleAcf>, ResourceEntry>('recurso', slug, mapWordPressArticle)
  }

  async getSummaEntry(slug: string): Promise<SummaEntry | null> {
    return this.getSingle<WordPressPost<WordPressArticleAcf>, SummaEntry>('summa', slug, mapWordPressArticle)
  }

  private async getCollection<TPost, TResult>(
    postType: string,
    mapper: Mapper<TPost, TResult>,
    { strict = false, paginate = false } = {},
  ): Promise<TResult[]> {
    if (!this.baseUrl) {
      if (strict) throw new Error('VITE_WORDPRESS_API_URL sin configurar')
      return []
    }

    try {
      const posts: TPost[] = []
      let totalPages = 1
      for (let page = 1; page <= totalPages; page++) {
        const batch = await this.request<TPost[]>(
          `${postType}?_embed=1&per_page=${DEFAULT_PER_PAGE}${page > 1 ? `&page=${page}` : ''}`,
          (response) => {
            const count = Number(response.headers?.get('X-WP-TotalPages'))
            if (paginate && page === 1 && Number.isInteger(count) && count > 0) totalPages = count
          },
        )
        posts.push(...batch)
      }
      return posts.map(mapper)
    } catch (error) {
      if (strict) throw error
      console.error(`[WordPressAdapter] Fallo al listar "${postType}" desde ${this.baseUrl}:`, error)
      return []
    }
  }

  private async getSingle<TPost, TResult>(
    postType: string,
    slug: string,
    mapper: Mapper<TPost, TResult>,
    { strict = false } = {},
  ): Promise<TResult | null> {
    if (!this.baseUrl) {
      if (strict) throw new Error('VITE_WORDPRESS_API_URL sin configurar')
      return null
    }

    try {
      const posts = await this.request<TPost[]>(
        `${postType}?_embed=1&slug=${encodeURIComponent(slug)}&per_page=1`,
      )
      return posts[0] ? mapper(posts[0]) : null
    } catch (error) {
      if (strict) throw error
      console.error(`[WordPressAdapter] Fallo al buscar "${postType}" con slug "${slug}" desde ${this.baseUrl}:`, error)
      return null
    }
  }

  private async request<T>(path: string, onResponse?: (response: Response) => void): Promise<T> {
    const response = await fetch(`${this.baseUrl}/${path}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10_000),
    })

    if (!response.ok) {
      throw new Error(`WordPress request failed with status ${response.status}`)
    }

    onResponse?.(response)
    return response.json() as Promise<T>
  }
}
