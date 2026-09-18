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
} from './types'
import type { SiteContent } from './site-content'
import { PERMANENT_COVERS, PERMANENT_PUBLICATION_SLUGS, REVIEWS } from '../data/constants'

// Las portadas permanentes tienen prioridad sobre `Publication.cover` sin
// importar el origen (ver PERMANENT_COVERS): se aplican una sola vez aquí en
// vez de repetirse en cada componente/página que lee una Publication.
function withPermanentCover(pub: Publication): Publication {
  const cover = PERMANENT_COVERS[pub.slug]
  return cover ? { ...pub, cover } : pub
}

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

  // Mismo criterio que las publicaciones permanentes: las reseñas reales de
  // esas obras (con `pubSlug`, ver REVIEWS en constants.ts) se muestran aunque
  // WordPress no tenga el CPT `resena` cargado. Las muestras ficticias (sin
  // `pubSlug`) NO se añaden: solo salen si el adaptador activo es mdx.
  async getReviews(): Promise<Review[]> {
    const remote = await this.base.getReviews()
    const known = new Set(remote.flatMap((r) => [r.id, r.url]))
    const missing = REVIEWS.filter(
      (r) => r.pubSlug && PERMANENT_PUBLICATION_SLUGS.includes(r.pubSlug) && !known.has(r.id) && !known.has(r.url),
    )
    return [...missing, ...remote]
  }

  getSummaEntries(): Promise<SummaEntry[]> {
    return this.base.getSummaEntries()
  }

  getSummaEntry(slug: string): Promise<SummaEntry | null> {
    return this.base.getSummaEntry(slug)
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
    // Las permanentes van primero para que sobrevivan a un slice() del caller
    // (p. ej. el destacado de la portada), cumpliendo la garantía del comentario de arriba.
    return [...missing, ...remote].map(withPermanentCover)
  }

  async getPublication(slug: string): Promise<Publication | null> {
    const remote = await this.base.getPublication(slug)
    const found = remote ?? (PERMANENT_PUBLICATION_SLUGS.includes(slug) ? await this.staticSource.getPublication(slug) : null)
    return found ? withPermanentCover(found) : null
  }
}

function createRepository(): ContentRepository {
  const adapter = import.meta.env.VITE_CMS === 'wordpress' ? new WordPressAdapter() : new MdxAdapter()
  return new PermanentPublicationsRepository(adapter, new MdxAdapter())
}

export const repository: ContentRepository = createRepository()

export type { ContentRepository }
