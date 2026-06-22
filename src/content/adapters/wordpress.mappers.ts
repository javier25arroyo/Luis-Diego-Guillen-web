import type { Article, Multimedia, Podcast, PubCategory, Publication, Review } from '../types'
import type {
  WordPressArticleAcf,
  WordPressMediaAcf,
  WordPressPost,
  WordPressPublicationAcf,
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
  }
}

export function mapWordPressPublication(post: WordPressPost<WordPressPublicationAcf>): Publication {
  return {
    id: String(post.id),
    slug: post.slug,
    cat: (post.acf?.cat ?? 'divulgacion') as PubCategory,
    title: rendered(post.title),
    genre: post.acf?.genre ?? '',
    year: stringValue(post.acf?.year),
    pages: numberValue(post.acf?.pages),
    publisher: post.acf?.publisher ?? '',
    awards: optionalString(post.acf?.awards),
    backcover: post.acf?.backcover ?? '',
    review: optionalString(post.acf?.review),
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
    excerpt: post.acf?.excerpt ?? rendered(post.excerpt),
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
  }
}
