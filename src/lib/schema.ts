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
    ...(opts.image ? { image: `${ctx.origin}${opts.image}` } : {}),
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

export function articleSchema(
  ctx: SchemaContext,
  opts: { title: string; description: string; path: string; datePublished: string; authorName: string },
) {
  const url = `${ctx.origin}${opts.path}`
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.title,
    description: opts.description,
    url,
    mainEntityOfPage: url,
    // Sin fecha real no se declara una vacía.
    ...(opts.datePublished ? { datePublished: opts.datePublished } : {}),
    author: authorRef(ctx, opts.authorName),
    publisher: { '@id': personId(ctx.origin) },
  }
}

export function bookSchema(
  ctx: SchemaContext,
  opts: { title: string; description: string; path: string; authorName: string; publisher: string; image?: string },
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: opts.title,
    description: opts.description,
    url: `${ctx.origin}${opts.path}`,
    author: authorRef(ctx, opts.authorName),
    publisher: opts.publisher,
    ...(opts.image ? { image: opts.image.startsWith('http') ? opts.image : `${ctx.origin}${opts.image}` } : {}),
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
