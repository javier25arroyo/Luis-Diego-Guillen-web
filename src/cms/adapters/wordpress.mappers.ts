import type { Article, Multimedia, Podcast, PubCategory, Publication, Review } from '../types'
import { DEFAULT_SITE_CONTENT, type SiteContent } from '../site-content'
import type {
  WordPressArticleAcf,
  WordPressMediaAcf,
  WordPressPost,
  WordPressPublicationAcf,
  WordPressSiteAreaItem,
  WordPressSiteContentAcf,
  WordPressSiteFooterColumn,
  WordPressSiteFooterFeature,
  WordPressSiteNavItem,
  WordPressSiteNewsItem,
  WordPressSiteStatItem,
  WordPressReviewAcf,
} from './wordpress.types'

function stripHtml(value: string | undefined): string {
  if (!value) return ''
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .trim()
}

function rendered(value: { rendered?: string } | undefined): string {
  return stripHtml(value?.rendered)
}

function renderedHtml(value: { rendered?: string } | undefined): string | undefined {
  const html = value?.rendered?.trim()
  return html ? html : undefined
}

function dateOnly(value: string | undefined): string {
  if (!value) return ''
  return value.slice(0, 10)
}

function numberValue(value: number | string | undefined): number {
  if (typeof value === 'number') return value
  if (typeof value === 'string') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
  }
  return 0
}

function stringValue(value: number | string | undefined): string {
  if (typeof value === 'number') return String(value)
  return value?.trim() ?? ''
}

function optionalString(value: string | undefined): string | undefined {
  const clean = value?.trim()
  return clean ? clean : undefined
}

function tagList(value: string[] | string | undefined): string[] {
  if (Array.isArray(value)) return value.filter(Boolean)
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)
  }
  return []
}

function mapList<TSource, TResult>(
  items: TSource[] | undefined,
  mapper: (item: TSource, index: number) => TResult,
  fallback: TResult[],
): TResult[] {
  if (!items?.length) return fallback
  return items.map(mapper)
}

function mapNavItem(item: WordPressSiteNavItem, index: number) {
  return {
    id: item.id?.trim() || `nav-${index}`,
    label: item.label?.trim() || '',
    to: item.to?.trim() || '/',
  }
}

function mapNewsItem(item: WordPressSiteNewsItem, index: number) {
  return {
    id: item.id?.trim() || `news-${index}`,
    date: item.date?.trim() || '',
    text: item.text?.trim() || '',
    href: optionalString(item.url),
  }
}

function mapStatItem(item: WordPressSiteStatItem, index: number) {
  return {
    value: item.value?.trim() || '',
    label: item.label?.trim() || `stat-${index}`,
  }
}

function mapSummaAreaItem(item: WordPressSiteAreaItem, index: number) {
  const title = item.title?.trim() || ''
  // Los recursos ya guardados en WordPress pueden no tener imagen. Se busca
  // su ilustración por título, nunca por posición: el cliente puede reordenar
  // las filas o añadir recursos. Una imagen elegida en WordPress tiene prioridad.
  const defaultArea = DEFAULT_SITE_CONTENT.summa.areas.find(
    (area) => area.title.normalize('NFC').toLowerCase() === title.normalize('NFC').toLowerCase(),
  )
  return {
    id: item.id?.trim() || `summa-${index}`,
    title,
    desc: item.desc?.trim() || '',
    image: optionalString(item.image) ?? defaultArea?.image,
  }
}

function mapFooterFeature(item: WordPressSiteFooterFeature, index: number) {
  return {
    label: item.label?.trim() || '',
    to: item.to?.trim() || '/',
    icon: item.icon ?? (index === 0 ? 'book' : index === 1 ? 'headphones' : 'play'),
  }
}

function mapFooterColumn(item: WordPressSiteFooterColumn, index: number) {
  return {
    title: item.title?.trim() || `col-${index}`,
    links: mapList(item.links, (link, _linkIndex) => ({
      label: link.label?.trim() || '',
      to: link.to?.trim() || '/',
    }), [] as { label: string; to: string }[]),
  }
}

export function mapWordPressSiteContent(post: WordPressPost<WordPressSiteContentAcf>): SiteContent {
  const acf = post.acf ?? {}
  return {
    ...DEFAULT_SITE_CONTENT,
    siteName: acf.site_name?.trim() || DEFAULT_SITE_CONTENT.siteName,
    roles: acf.roles?.trim() || DEFAULT_SITE_CONTENT.roles,
    tagline: acf.tagline?.trim() || DEFAULT_SITE_CONTENT.tagline,
    email: acf.email?.trim() || DEFAULT_SITE_CONTENT.email,
    license: acf.license?.trim() || DEFAULT_SITE_CONTENT.license,
    nav: mapList(acf.nav_items, mapNavItem, DEFAULT_SITE_CONTENT.nav),
    // A diferencia del resto de campos, un valor vacío en WordPress OCULTA la red
    // (no restaura la del código): es la forma de quitar una red del pie. Solo
    // una clave ausente (WordPress sin el campo) usa la del código.
    social: DEFAULT_SITE_CONTENT.social.map((network) => {
      const value = (acf as Record<string, unknown>)[`social_${network.id}`]
      return typeof value === 'string' ? { ...network, url: value.trim() } : network
    }),
    home: {
      ...DEFAULT_SITE_CONTENT.home,
      heroEyebrow: acf.home_hero_eyebrow?.trim() || DEFAULT_SITE_CONTENT.home.heroEyebrow,
      heroTitle: acf.home_hero_title?.trim() || DEFAULT_SITE_CONTENT.home.heroTitle,
      heroLead: acf.home_hero_lead?.trim() || DEFAULT_SITE_CONTENT.home.heroLead,
      heroFeaturedTitle: acf.home_featured_title?.trim() || DEFAULT_SITE_CONTENT.home.heroFeaturedTitle,
      heroFeaturedSlug: acf.home_featured_slug?.trim() || DEFAULT_SITE_CONTENT.home.heroFeaturedSlug,
      heroImageLabel: acf.home_image_label?.trim() || DEFAULT_SITE_CONTENT.home.heroImageLabel,
      news: mapList(acf.home_news, mapNewsItem, DEFAULT_SITE_CONTENT.home.news),
      stats: mapList(acf.home_stats, mapStatItem, DEFAULT_SITE_CONTENT.home.stats),
      articlesEyebrow: acf.home_articles_eyebrow?.trim() || DEFAULT_SITE_CONTENT.home.articlesEyebrow,
      publicationsEyebrow: acf.home_publications_eyebrow?.trim() || DEFAULT_SITE_CONTENT.home.publicationsEyebrow,
      summaEyebrow: acf.home_summa_eyebrow?.trim() || DEFAULT_SITE_CONTENT.home.summaEyebrow,
      summaTitle: acf.home_summa_title?.trim() || DEFAULT_SITE_CONTENT.home.summaTitle,
      summaLead: acf.home_summa_lead?.trim() || DEFAULT_SITE_CONTENT.home.summaLead,
      podcastsEyebrow: acf.home_podcasts_eyebrow?.trim() || DEFAULT_SITE_CONTENT.home.podcastsEyebrow,
      multimediaEyebrow: acf.home_multimedia_eyebrow?.trim() || DEFAULT_SITE_CONTENT.home.multimediaEyebrow,
      newsletterEyebrow: acf.home_newsletter_eyebrow?.trim() || DEFAULT_SITE_CONTENT.home.newsletterEyebrow,
      newsletterTitle: acf.home_newsletter_title?.trim() || DEFAULT_SITE_CONTENT.home.newsletterTitle,
      newsletterLead: acf.home_newsletter_lead?.trim() || DEFAULT_SITE_CONTENT.home.newsletterLead,
    },
    author: {
      ...DEFAULT_SITE_CONTENT.author,
      eyebrow: acf.author_eyebrow?.trim() || DEFAULT_SITE_CONTENT.author.eyebrow,
      name: acf.author_name?.trim() || DEFAULT_SITE_CONTENT.author.name,
      intro: acf.author_intro?.filter(Boolean) || DEFAULT_SITE_CONTENT.author.intro,
      stats: mapList(acf.author_stats, mapStatItem, DEFAULT_SITE_CONTENT.author.stats),
      signatureLabel: acf.author_signature?.trim() || DEFAULT_SITE_CONTENT.author.signatureLabel,
      portrait: acf.author_portrait?.trim() || DEFAULT_SITE_CONTENT.author.portrait,
      portraitLabel: acf.author_portrait_label?.trim() || DEFAULT_SITE_CONTENT.author.portraitLabel,
      articlesCta: acf.author_articles_cta?.trim() || DEFAULT_SITE_CONTENT.author.articlesCta,
      publicationsCta: acf.author_publications_cta?.trim() || DEFAULT_SITE_CONTENT.author.publicationsCta,
    },
    summa: {
      ...DEFAULT_SITE_CONTENT.summa,
      eyebrow: acf.summa_eyebrow?.trim() || DEFAULT_SITE_CONTENT.summa.eyebrow,
      title: acf.summa_title?.trim() || DEFAULT_SITE_CONTENT.summa.title,
      intro: acf.summa_intro?.trim() || DEFAULT_SITE_CONTENT.summa.intro,
      areas: mapList(acf.summa_areas, mapSummaAreaItem, DEFAULT_SITE_CONTENT.summa.areas),
      resourcesTitle: acf.summa_resources_title?.trim() || DEFAULT_SITE_CONTENT.summa.resourcesTitle,
    },
    footer: {
      ...DEFAULT_SITE_CONTENT.footer,
      eyebrow: acf.footer_eyebrow?.trim() || DEFAULT_SITE_CONTENT.footer.eyebrow,
      summary: acf.footer_summary?.trim() || DEFAULT_SITE_CONTENT.footer.summary,
      features: mapList(acf.footer_features, mapFooterFeature, DEFAULT_SITE_CONTENT.footer.features),
      columns: mapList(acf.footer_columns, mapFooterColumn, DEFAULT_SITE_CONTENT.footer.columns),
      subscribeLabel: acf.footer_subscribe_label?.trim() || DEFAULT_SITE_CONTENT.footer.subscribeLabel,
      emailLabel: acf.footer_email_label?.trim() || DEFAULT_SITE_CONTENT.footer.emailLabel,
      legal: acf.footer_legal?.trim() || DEFAULT_SITE_CONTENT.footer.legal,
    },
    contact: {
      ...DEFAULT_SITE_CONTENT.contact,
      eyebrow: acf.contact_eyebrow?.trim() || DEFAULT_SITE_CONTENT.contact.eyebrow,
      title: acf.contact_title?.trim() || DEFAULT_SITE_CONTENT.contact.title,
      intro: acf.contact_intro?.trim() || DEFAULT_SITE_CONTENT.contact.intro,
      policy: acf.contact_policy?.trim() || DEFAULT_SITE_CONTENT.contact.policy,
    },
    legal: {
      license: acf.policy_license?.trim() || DEFAULT_SITE_CONTENT.legal.license,
      participation: acf.policy_participation?.trim() || DEFAULT_SITE_CONTENT.legal.participation,
      privacy: acf.policy_privacy?.trim() || DEFAULT_SITE_CONTENT.legal.privacy,
    },
  }
}

export function mapWordPressArticle(post: WordPressPost<WordPressArticleAcf>): Article {
  return {
    id: String(post.id),
    slug: post.slug,
    category: post.acf?.category ?? '',
    title: rendered(post.title),
    date: dateOnly(post.date),
    readTime: post.acf?.read_time ?? '',
    reads: numberValue(post.acf?.reads),
    excerpt: rendered(post.excerpt),
    tags: tagList(post.acf?.tags),
    body: renderedHtml(post.content),
    image: featuredImage(post),
    imageRatio: featuredImageRatio(post),
    modified: optionalString(dateOnly(post.modified)),
  }
}

// Portada = imagen destacada de la publicación. Se prefiere `medium_large`
// (768 px) al original: WordPress la genera solo si el original es mayor.
function featuredImage(post: Pick<WordPressPost, '_embedded'>): string | undefined {
  const media = post._embedded?.['wp:featuredmedia']?.[0]
  return optionalString(media?.media_details?.sizes?.medium_large?.source_url ?? media?.source_url)
}

// Ancho / alto del original (medium_large lo escala sin recortar, así que es
// la misma proporción). Sin medidas, undefined: la imagen se recorta como antes.
function featuredImageRatio(post: Pick<WordPressPost, '_embedded'>): number | undefined {
  const { width, height } = post._embedded?.['wp:featuredmedia']?.[0]?.media_details ?? {}
  return width && height && width > 0 && height > 0 ? width / height : undefined
}

export function mapWordPressPublication(post: WordPressPost<WordPressPublicationAcf>): Publication {
  return {
    id: String(post.id),
    slug: post.slug,
    cat: (post.acf?.cat ?? 'divulgacion') as PubCategory,
    title: rendered(post.title),
    genre: stripHtml(post.acf?.genre),
    year: stringValue(post.acf?.year),
    pages: numberValue(post.acf?.pages),
    isbn: optionalString(post.acf?.isbn),
    publisher: stripHtml(post.acf?.publisher),
    awards: optionalString(stripHtml(post.acf?.awards)),
    backcover: stripHtml(post.acf?.backcover),
    review: optionalString(stripHtml(post.acf?.review)),
    buyUrl: optionalString(post.acf?.buy_url),
    cover: featuredImage(post),
    coverRatio: featuredImageRatio(post),
  }
}

export function mapWordPressMediaItem(post: WordPressPost<WordPressMediaAcf>): Podcast | Multimedia {
  return {
    id: String(post.id),
    slug: post.slug,
    category: post.acf?.category ?? '',
    title: rendered(post.title),
    date: dateOnly(post.date),
    duration: post.acf?.duration ?? '',
    plays: numberValue(post.acf?.plays),
    excerpt: post.acf?.excerpt ? stripHtml(post.acf.excerpt) : rendered(post.excerpt),
    body: renderedHtml(post.content),
    image: featuredImage(post),
    imageRatio: featuredImageRatio(post),
  }
}

export function mapWordPressReview(post: WordPressPost<WordPressReviewAcf>): Review {
  return {
    id: String(post.id),
    title: rendered(post.title),
    source: post.acf?.source ?? '',
    date: post.acf?.date_label ?? dateOnly(post.date),
    about: post.acf?.about ?? '',
    url: post.acf?.url ?? '#',
    by: optionalString(stripHtml(post.acf?.by)),
    excerpt: optionalString(stripHtml(post.acf?.excerpt)),
    pubSlug: optionalString(post.acf?.pub_slug),
  }
}
