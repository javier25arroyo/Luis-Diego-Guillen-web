export interface WordPressRenderedField {
  rendered?: string
}

export interface WordPressFeaturedMedia {
  source_url?: string
  alt_text?: string
}

export interface WordPressEmbedded {
  'wp:featuredmedia'?: WordPressFeaturedMedia[]
}

export interface WordPressPost<TAcf = Record<string, unknown>> {
  id: number
  slug: string
  date: string
  title?: WordPressRenderedField
  excerpt?: WordPressRenderedField
  content?: WordPressRenderedField
  acf?: TAcf
  _embedded?: WordPressEmbedded
}

export interface WordPressArticleAcf {
  category?: string
  read_time?: string
  reads?: number | string
  tags?: string[] | string
}

export interface WordPressPublicationAcf {
  cat?: string
  genre?: string
  year?: string | number
  pages?: number | string
  publisher?: string
  awards?: string
  backcover?: string
  review?: string
}

export interface WordPressMediaAcf {
  category?: string
  duration?: string
  plays?: number | string
  excerpt?: string
}

export interface WordPressReviewAcf {
  source?: string
  date_label?: string
  about?: string
  url?: string
}
