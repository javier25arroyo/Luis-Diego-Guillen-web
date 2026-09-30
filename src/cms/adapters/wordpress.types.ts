export interface WordPressRenderedField {
  rendered?: string
}

export interface WordPressFeaturedMedia {
  source_url?: string
  alt_text?: string
  media_details?: {
    // Medidas del original; los tamaños derivados conservan su proporción.
    width?: number
    height?: number
    // WordPress genera tamaños derivados solo si el original es mayor que ellos.
    sizes?: { medium_large?: { source_url?: string } }
  }
}

export interface WordPressEmbedded {
  'wp:featuredmedia'?: WordPressFeaturedMedia[]
}

export interface WordPressPost<TAcf = Record<string, unknown>> {
  id: number
  slug: string
  date: string
  modified?: string
  title?: WordPressRenderedField
  excerpt?: WordPressRenderedField
  content?: WordPressRenderedField
  acf?: TAcf
  _embedded?: WordPressEmbedded
}

export interface WordPressPage<TAcf = Record<string, unknown>> extends WordPressPost<TAcf> {}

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
  isbn?: string
  publisher?: string
  awards?: string
  backcover?: string
  review?: string
  buy_url?: string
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
  by?: string
  excerpt?: string
  pub_slug?: string
}

export interface WordPressSiteNavItem {
  id?: string
  label?: string
  to?: string
}

export interface WordPressSiteNewsItem {
  id?: string
  date?: string
  text?: string
  url?: string
}

export interface WordPressSiteStatItem {
  value?: string
  label?: string
}

export interface WordPressSiteAreaItem {
  id?: string
  slug?: string
  title?: string
  desc?: string
  // URL de la imagen; el mu-plugin convierte el ID de adjunto a URL.
  image?: string
}

export interface WordPressSiteFooterLink {
  label?: string
  to?: string
}

export interface WordPressSiteFooterColumn {
  title?: string
  links?: WordPressSiteFooterLink[]
}

export interface WordPressSiteFooterFeature {
  label?: string
  to?: string
  icon?: 'book' | 'headphones' | 'play'
}

export interface WordPressSiteContentAcf {
  site_name?: string
  roles?: string
  tagline?: string
  email?: string
  license?: string
  nav_items?: WordPressSiteNavItem[]
  // URL completa de cada red; vacío = la red no se muestra en el pie.
  social_facebook?: string
  social_instagram?: string
  social_spotify?: string
  social_youtube?: string
  social_x?: string
  social_linkedin?: string
  home_hero_eyebrow?: string
  home_hero_title?: string
  home_hero_lead?: string
  home_featured_title?: string
  home_featured_slug?: string
  home_image_label?: string
  home_news?: WordPressSiteNewsItem[]
  home_stats?: WordPressSiteStatItem[]
  home_articles_eyebrow?: string
  home_publications_eyebrow?: string
  home_summa_eyebrow?: string
  home_summa_title?: string
  home_summa_lead?: string
  home_podcasts_eyebrow?: string
  home_multimedia_eyebrow?: string
  home_newsletter_eyebrow?: string
  home_newsletter_title?: string
  home_newsletter_lead?: string
  author_eyebrow?: string
  author_name?: string
  author_intro?: string[]
  author_stats?: WordPressSiteStatItem[]
  author_signature?: string
  // URL de la imagen; el mu-plugin convierte el ID de adjunto a URL.
  author_portrait?: string
  author_portrait_label?: string
  author_articles_cta?: string
  author_publications_cta?: string
  summa_eyebrow?: string
  summa_title?: string
  summa_intro?: string
  summa_areas?: WordPressSiteAreaItem[]
  summa_resources_title?: string
  footer_eyebrow?: string
  footer_summary?: string
  footer_features?: WordPressSiteFooterFeature[]
  footer_columns?: WordPressSiteFooterColumn[]
  footer_subscribe_label?: string
  footer_email_label?: string
  footer_legal?: string
  contact_eyebrow?: string
  contact_title?: string
  contact_intro?: string
  contact_policy?: string
  policy_license?: string
  policy_participation?: string
  policy_privacy?: string
}
