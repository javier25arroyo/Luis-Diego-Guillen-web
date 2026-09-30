export type PubCategory = 'novelas' | 'divulgacion' | 'relatos' | 'ensayos' | 'colaboraciones'

export interface Article {
  id: string
  slug: string
  category: string
  title: string
  date: string
  readTime: string
  reads: number
  excerpt: string
  tags: string[]
  body?: string
  // Imagen destacada de WordPress: tarjeta del listado, og:image y `image` del JSON-LD.
  image?: string
  // Proporción real (ancho / alto) de `image`: decide si se recorta o se
  // muestra completa (ver src/lib/image-fit.ts).
  imageRatio?: number
  // Última edición (YYYY-MM-DD): `dateModified` y `<lastmod>` del sitemap.
  modified?: string
}

export interface Publication {
  id: string
  slug: string
  cat: PubCategory
  title: string
  genre: string
  year: string
  pages: number
  // Solo para el JSON-LD `Book`; no se muestra en la ficha.
  isbn?: string
  publisher: string
  awards?: string
  backcover: string
  review?: string
  cover?: string
  // Proporción real (ancho / alto) de `cover`; ver Article.imageRatio.
  coverRatio?: number
  // Dónde conseguir la obra (tienda o editorial). Sin valor, el botón
  // "Obtener" abre un correo al autor.
  buyUrl?: string
}

export interface Podcast {
  id: string
  slug: string
  category: string
  title: string
  date: string
  duration: string
  plays: number
  excerpt: string
  body?: string
  // Imagen destacada de WordPress: tarjeta del listado y miniatura del `VideoObject`.
  image?: string
  // Proporción real (ancho / alto) de `image`; ver Article.imageRatio.
  imageRatio?: number
}

export interface Multimedia extends Podcast {}

export interface Review {
  id: string
  title: string
  source: string
  date: string
  about: string
  url: string
  // Nombre de quien escribió la reseña (persona autora/crítica), no el autor
  // de la obra reseñada. Opcional: las muestras ficticias (ver constants.ts)
  // no llevan una porque no hay reseña real detrás.
  by?: string
  // Texto completo de la reseña (el fragmento que aportó la fuente), para
  // leerla entera sin salir del sitio. `url` sigue apuntando al artículo
  // original completo.
  excerpt?: string
  // Slug de la Publication reseñada, para mostrar su portada real en vez del
  // placeholder genérico "fuente". Sin match (o sin `cover` esa obra), se
  // mantiene el placeholder.
  pubSlug?: string
}

// Mismo shape que Article: las entradas de Summa Scientiae son piezas
// editoriales igual que un artículo, solo que viven en su propio CPT/ruta.
export type SummaEntry = Article
export type ResourceEntry = Article
