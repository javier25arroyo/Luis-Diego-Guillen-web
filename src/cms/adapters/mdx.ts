import type { Article, Publication, Podcast, Multimedia, PubCategory, SummaEntry, ResourceEntry } from '../types'
import type { ContentRepository } from '../repository'
import { REVIEWS } from '../../data/constants'
import type { Review } from '../types'
import { DEFAULT_SITE_CONTENT, type SiteContent } from '../site-content'

const articleModules = import.meta.glob('../../data/articles/*.mdx', { eager: true })
const publicationModules = import.meta.glob('../../data/publications/*.mdx', { eager: true })
const podcastModules = import.meta.glob('../../data/podcasts/*.mdx', { eager: true })
const multimediaModules = import.meta.glob('../../data/multimedia/*.mdx', { eager: true })
const summaModules = import.meta.glob('../../data/summa-entradas/*.mdx', { eager: true })
const resourceModules = import.meta.glob('../../data/recursos/*.mdx', { eager: true })

function fromModules<T>(modules: Record<string, unknown>): T[] {
  return Object.values(modules).map((m) => (m as { frontmatter: T }).frontmatter)
}

export class MdxAdapter implements ContentRepository {
  async getSiteContent(): Promise<SiteContent> {
    return DEFAULT_SITE_CONTENT
  }

  async getArticles(): Promise<Article[]> {
    return fromModules<Article>(articleModules)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }

  async getArticle(slug: string): Promise<Article | null> {
    return fromModules<Article>(articleModules).find((a) => a.slug === slug) ?? null
  }

  async getPublications(cat?: PubCategory): Promise<Publication[]> {
    // year vacío ("") es un placeholder para obras sin fecha aún; Number("") da 0
    // y las hundiría al final del listado como si fueran las más antiguas, así
    // que se tratan como "sin fecha" y se muestran primero (Infinity).
    const sortKey = (year: string) => (year && !Number.isNaN(Number(year)) ? Number(year) : Infinity)
    const all = fromModules<Publication>(publicationModules)
      .sort((a, b) => sortKey(b.year) - sortKey(a.year))
    return cat ? all.filter((p) => p.cat === cat) : all
  }

  async getPublication(slug: string): Promise<Publication | null> {
    return fromModules<Publication>(publicationModules).find((p) => p.slug === slug) ?? null
  }

  async getPodcasts(): Promise<Podcast[]> {
    return fromModules<Podcast>(podcastModules)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }

  async getPodcast(slug: string): Promise<Podcast | null> {
    return fromModules<Podcast>(podcastModules).find((p) => p.slug === slug) ?? null
  }

  async getMultimedia(): Promise<Multimedia[]> {
    return fromModules<Multimedia>(multimediaModules)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }

  async getMultimediaItem(slug: string): Promise<Multimedia | null> {
    return fromModules<Multimedia>(multimediaModules).find((m) => m.slug === slug) ?? null
  }

  async getReviews(): Promise<Review[]> {
    return REVIEWS
  }

  async getSummaEntries(): Promise<SummaEntry[]> {
    return fromModules<SummaEntry>(summaModules)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }

  async getResourceEntries(): Promise<ResourceEntry[]> {
    return fromModules<ResourceEntry>(resourceModules)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }

  async getResourceEntry(slug: string): Promise<ResourceEntry | null> {
    return (await this.getResourceEntries()).find((entry) => entry.slug === slug) ?? null
  }

  async getSummaEntry(slug: string): Promise<SummaEntry | null> {
    return fromModules<SummaEntry>(summaModules).find((s) => s.slug === slug) ?? null
  }
}
