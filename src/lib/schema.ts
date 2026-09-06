export interface SchemaContext {
  origin: string
}

export function websiteSchema(ctx: SchemaContext, name: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name,
    url: ctx.origin,
  }
}

export function personSchema(
  ctx: SchemaContext,
  opts: {
    name: string;
    description: string;
    alternateName?: string;
    jobTitle?: string;
    sameAs?: string[];
    award?: string[];
    knowsAbout?: string[];
  },
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: opts.name,
    ...(opts.alternateName ? { alternateName: opts.alternateName } : {}),
    description: opts.description,
    url: ctx.origin,
    ...(opts.jobTitle ? { jobTitle: opts.jobTitle } : {}),
    ...(opts.sameAs ? { sameAs: opts.sameAs } : {}),
    ...(opts.award ? { award: opts.award } : {}),
    ...(opts.knowsAbout ? { knowsAbout: opts.knowsAbout } : {}),
  }
}

export function articleSchema(
  ctx: SchemaContext,
  opts: { title: string; description: string; path: string; datePublished: string; authorName: string },
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.title,
    description: opts.description,
    url: `${ctx.origin}${opts.path}`,
    datePublished: opts.datePublished,
    author: { '@type': 'Person', name: opts.authorName },
  }
}

export function bookSchema(
  ctx: SchemaContext,
  opts: { title: string; description: string; path: string; authorName: string; publisher: string },
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: opts.title,
    description: opts.description,
    url: `${ctx.origin}${opts.path}`,
    author: { '@type': 'Person', name: opts.authorName },
    publisher: opts.publisher,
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
    author: { '@type': 'Person', name: opts.authorName },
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
