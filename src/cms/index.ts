import { MdxAdapter } from './adapters/mdx'
import { WordPressAdapter } from './adapters/wordpress'
import type { ContentRepository } from './repository'
import type {
  Article,
  Multimedia,
  Podcast,
  Publication,
  PubCategory,
  Review,
  SummaEntry,
  ResourceEntry,
} from './types'
import type { SiteContent } from './site-content'
import { PERMANENT_PUBLICATION_SLUGS, REVIEWS } from '../data/constants'

// WordPress manda. Las obras permanentes (PERMANENT_PUBLICATION_SLUGS) y sus
// reseñas reales viven además en el código, pero SOLO como respaldo: se usan
// cuando WordPress no responde (red caída, error HTTP, URL sin configurar).
// Si WordPress responde sin una entrada (borrador, papelera, aún no cargada),
// no se resucita: así el cliente puede despublicar o cambiar esas obras.
// El adaptador WordPress lanza en publicaciones y reseñas para poder distinguir
// ambos casos (ver `strict` en adapters/wordpress.ts).
class PermanentPublicationsRepository implements ContentRepository {
  constructor(
    private readonly base: ContentRepository,
    private readonly staticSource: ContentRepository,
  ) {}

  getSiteContent(): Promise<SiteContent> {
    return this.base.getSiteContent()
  }

  getArticles(): Promise<Article[]> {
    return this.base.getArticles()
  }

  getArticle(slug: string): Promise<Article | null> {
    return this.base.getArticle(slug)
  }

  getPodcasts(): Promise<Podcast[]> {
    return this.base.getPodcasts()
  }

  getPodcast(slug: string): Promise<Podcast | null> {
    return this.base.getPodcast(slug)
  }

  getMultimedia(): Promise<Multimedia[]> {
    return this.base.getMultimedia()
  }

  getMultimediaItem(slug: string): Promise<Multimedia | null> {
    return this.base.getMultimediaItem(slug)
  }

  // Respaldo: solo las reseñas reales de las obras permanentes (con `pubSlug`,
  // ver REVIEWS en constants.ts). Las muestras ficticias (sin `pubSlug`) NO
  // se usan: solo salen si el adaptador activo es mdx.
  getReviews(): Promise<Review[]> {
    return this.orFallback(
      'reseñas',
      () => this.base.getReviews(),
      () => REVIEWS.filter((r) => r.pubSlug && PERMANENT_PUBLICATION_SLUGS.includes(r.pubSlug)),
    )
  }

  getSummaEntries(): Promise<SummaEntry[]> {
    return this.base.getSummaEntries()
  }

  getSummaEntry(slug: string): Promise<SummaEntry | null> {
    return this.base.getSummaEntry(slug)
  }

  getResourceEntries(): Promise<ResourceEntry[]> {
    return this.base.getResourceEntries()
  }

  getResourceEntry(slug: string): Promise<ResourceEntry | null> {
    return this.base.getResourceEntry(slug)
  }

  getPublications(cat?: PubCategory): Promise<Publication[]> {
    return this.orFallback(
      'publicaciones',
      () => this.base.getPublications(cat),
      async () =>
        (await this.staticSource.getPublications(cat)).filter((p) => PERMANENT_PUBLICATION_SLUGS.includes(p.slug)),
    )
  }

  getPublication(slug: string): Promise<Publication | null> {
    return this.orFallback(
      `la publicación "${slug}"`,
      () => this.base.getPublication(slug),
      async () => (PERMANENT_PUBLICATION_SLUGS.includes(slug) ? this.staticSource.getPublication(slug) : null),
    )
  }

  private async orFallback<T>(what: string, fromBase: () => Promise<T>, fallback: () => Promise<T> | T): Promise<T> {
    try {
      return await fromBase()
    } catch (error) {
      console.error(`[repository] WordPress no respondió al pedir ${what}; se usa el respaldo del código:`, error)
      return fallback()
    }
  }
}

function createRepository(): ContentRepository {
  const adapter = import.meta.env.VITE_CMS === 'wordpress' ? new WordPressAdapter() : new MdxAdapter()
  return new PermanentPublicationsRepository(adapter, new MdxAdapter())
}

export const repository: ContentRepository = createRepository()

export type { ContentRepository }
