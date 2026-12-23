export interface SchemaContext {
  origin: string
}

// `JSON.stringify` no escapa `/`, así que un valor con `</script` literal
// rompe el elemento `<script>` (set:html) antes de que el navegador lo
// parsee como JSON. Escapar `<` a `<` lo neutraliza sin alterar el JSON.
export const toJsonLd = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c')

// `@id` estables: sin ellos cada bloque JSON-LD es un nodo suelto y Google no
// puede fusionar las menciones del sitio en una sola entidad — que es justo lo
// que hace falta para distinguir al autor de sus homónimos (hay al menos un
// Luis Diego Guillén Jiménez, académico del mismo TEC, con ORCID y Wikidata
// propios). Con `@id` + `publisher`, WebSite y Person quedan enlazados.
export const personId = (origin: string) => `${origin}/#person`
export const websiteId = (origin: string) => `${origin}/#website`

// Las imágenes de WordPress ya llegan absolutas; las locales (`/images/…`) no.
const absolute = (ctx: SchemaContext, url: string) => (url.startsWith('http') ? url : `${ctx.origin}${url}`)

export function websiteSchema(ctx: SchemaContext, name: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': websiteId(ctx.origin),
    name,
    url: ctx.origin,
    publisher: { '@id': personId(ctx.origin) },
    inLanguage: 'es',
  }
}

export function personSchema(
  ctx: SchemaContext,
  opts: {
    name: string;
    description: string;
    alternateName?: string;
    jobTitle?: string | string[];
    sameAs?: string[];
    award?: string[];
    knowsAbout?: string[];
    image?: string;
    worksFor?: { name: string; url: string };
    birthPlace?: string;
  },
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': personId(ctx.origin),
    name: opts.name,
    ...(opts.alternateName ? { alternateName: opts.alternateName } : {}),
    description: opts.description,
    url: ctx.origin,
    mainEntityOfPage: `${ctx.origin}/autor`,
    ...(opts.image ? { image: absolute(ctx, opts.image) } : {}),
    ...(opts.jobTitle ? { jobTitle: opts.jobTitle } : {}),
    // El empleador va en `worksFor`, no en `sameAs`: `sameAs` es para páginas
    // que hablan de ESTA persona, no para la portada de la institución.
    ...(opts.worksFor
      ? {
          worksFor: {
            '@type': 'CollegeOrUniversity',
            name: opts.worksFor.name,
            url: opts.worksFor.url,
          },
        }
      : {}),
    ...(opts.birthPlace ? { birthPlace: { '@type': 'Place', name: opts.birthPlace } } : {}),
    ...(opts.sameAs ? { sameAs: opts.sameAs } : {}),
    ...(opts.award ? { award: opts.award } : {}),
    ...(opts.knowsAbout ? { knowsAbout: opts.knowsAbout } : {}),
  }
}

// `author` lleva `@id` + `name`: el `@id` deja que Google fusione este autor
// con el nodo Person de `personSchema` (mismo criterio del comentario de
// arriba); `name` queda igual para que el rich result siga mostrando el
// nombre sin depender de que el crawler resuelva la referencia.
function authorRef(ctx: SchemaContext, authorName: string) {
  return { '@id': personId(ctx.origin), '@type': 'Person', name: authorName }
}

// Declara /autor como la página de perfil de la persona (el nodo Person completo
// ya va en todas las páginas desde Layout; aquí se referencia por `@id`).
export function profilePageSchema(ctx: SchemaContext, name: string) {
  const url = `${ctx.origin}/autor`
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': url,
    url,
    inLanguage: 'es',
    isPartOf: { '@id': websiteId(ctx.origin) },
    mainEntity: authorRef(ctx, name),
  }
}

export function articleSchema(
  ctx: SchemaContext,
  opts: {
    title: string
    description: string
    path: string
    datePublished: string
    authorName: string
    image?: string
    dateModified?: string
  },
) {
  const url = `${ctx.origin}${opts.path}`
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.title,
    description: opts.description,
    url,
    mainEntityOfPage: url,
    ...(opts.image ? { image: absolute(ctx, opts.image) } : {}),
    // Sin fecha real no se declara una vacía.
    ...(opts.datePublished ? { datePublished: opts.datePublished } : {}),
    ...(opts.dateModified ? { dateModified: opts.dateModified } : {}),
    author: authorRef(ctx, opts.authorName),
    publisher: { '@id': personId(ctx.origin) },
  }
}

export function bookSchema(
  ctx: SchemaContext,
  opts: {
    title: string
    description: string
    path: string
    authorName: string
    publisher: string
    image?: string
    // Vacíos o 0 = el cliente aún no los aportó: no se declaran.
    year?: string
    pages?: number
    isbn?: string
    awards?: string[]
  },
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: opts.title,
    description: opts.description,
    url: `${ctx.origin}${opts.path}`,
    inLanguage: 'es',
    author: authorRef(ctx, opts.authorName),
    publisher: { '@type': 'Organization', name: opts.publisher },
    ...(opts.image ? { image: absolute(ctx, opts.image) } : {}),
    ...(opts.year ? { datePublished: opts.year } : {}),
    ...(opts.pages ? { numberOfPages: opts.pages } : {}),
    ...(opts.isbn ? { isbn: opts.isbn } : {}),
    ...(opts.awards?.length ? { award: opts.awards } : {}),
  }
}

// "5:16" o "1:02:03" → "PT5M16S" / "PT1H2M3S" (ISO 8601). Otro formato → undefined.
export function isoDuration(value: string): string | undefined {
  if (!/^\d+(:\d{1,2}){1,2}$/.test(value.trim())) return undefined
  const [s = 0, m = 0, h = 0] = value.trim().split(':').map(Number).reverse()
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${s || (!h && !m) ? `${s}S` : ''}`
}

// Id del primer video de YouTube incrustado en el HTML del cuerpo (WordPress
// convierte en <iframe> una URL de YouTube pegada sola en un párrafo).
export function youtubeId(html: string | undefined): string | undefined {
  return html?.match(/<iframe[^>]+src="https:\/\/www\.youtube(?:-nocookie)?\.com\/embed\/([\w-]{11})/)?.[1]
}

// Solo tiene sentido cuando el video se reproduce en la página: Google ignora
// un VideoObject cuyo video no está incrustado (por eso no se emite para un
// simple enlace a Facebook).
export function videoSchema(
  ctx: SchemaContext,
  opts: {
    title: string
    description: string
    path: string
    datePublished: string
    authorName: string
    youtubeId: string
    image?: string
    duration?: string
  },
) {
  const duration = opts.duration ? isoDuration(opts.duration) : undefined
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: opts.title,
    description: opts.description,
    url: `${ctx.origin}${opts.path}`,
    thumbnailUrl: opts.image ? absolute(ctx, opts.image) : `https://i.ytimg.com/vi/${opts.youtubeId}/hqdefault.jpg`,
    uploadDate: opts.datePublished,
    embedUrl: `https://www.youtube.com/embed/${opts.youtubeId}`,
    ...(duration ? { duration } : {}),
    author: authorRef(ctx, opts.authorName),
  }
}

export function creativeWorkSchema(
  ctx: SchemaContext,
  opts: { title: string; description: string; path: string; datePublished: string; authorName: string },
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: opts.title,
    description: opts.description,
    url: `${ctx.origin}${opts.path}`,
    datePublished: opts.datePublished,
    author: authorRef(ctx, opts.authorName),
  }
}

export function reviewSchema(
  ctx: SchemaContext,
  opts: {
    bookTitle: string
    bookPath: string
    reviewBody: string
    publication: string
    reviewerName?: string
    datePublished?: string
  },
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Review',
    itemReviewed: { '@type': 'Book', name: opts.bookTitle, url: `${ctx.origin}${opts.bookPath}` },
    reviewBody: opts.reviewBody,
    author: opts.reviewerName
      ? { '@type': 'Person', name: opts.reviewerName }
      : { '@type': 'Organization', name: opts.publication },
    publisher: { '@type': 'Organization', name: opts.publication },
    ...(opts.datePublished ? { datePublished: opts.datePublished } : {}),
  }
}

export function breadcrumbSchema(ctx: SchemaContext, items: { label: string; href?: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.label,
      ...(it.href ? { item: `${ctx.origin}${it.href}` } : {}),
    })),
  }
}
