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
} from './types'
import type { SiteContent } from './site-content'
import { PERMANENT_PUBLICATION_SLUGS } from '../data/constants'

// Garantiza que las obras permanentes (ver PERMANENT_COVERS) siempre estén
// presentes, aunque el adaptador activo (WordPress) no tenga esas entradas o
// esté inalcanzable: se muestran directamente desde los datos locales.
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

  getReviews(): Promise<Review[]> {
    return this.base.getReviews()
  }

  async getPublications(cat?: PubCategory): Promise<Publication[]> {
    const [remote, permanent] = await Promise.all([
      this.base.getPublications(cat),
      this.staticSource.getPublications(cat),
    ])
    const remoteSlugs = new Set(remote.map((p) => p.slug))
    const missing = permanent.filter(
      (p) => PERMANENT_PUBLICATION_SLUGS.includes(p.slug) && !remoteSlugs.has(p.slug),
    )
    return [...remote, ...missing]
  }

  async getPublication(slug: string): Promise<Publication | null> {
    const remote = await this.base.getPublication(slug)
    if (remote) return remote
    if (!PERMANENT_PUBLICATION_SLUGS.includes(slug)) return null
    return this.staticSource.getPublication(slug)
  }
}

function createRepository(): ContentRepository {
  const adapter = import.meta.env.VITE_CMS === 'wordpress' ? new WordPressAdapter() : new MdxAdapter()
  return new PermanentPublicationsRepository(adapter, new MdxAdapter())
}

export const repository: ContentRepository = createRepository()

export type { ContentRepository }
