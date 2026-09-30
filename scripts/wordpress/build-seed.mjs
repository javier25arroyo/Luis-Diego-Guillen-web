// Genera wordpress-config/mu-plugins/ldg-seed-data.json: los valores que hoy viven
// en el código y que la siembra (ldg-seed.php) copia a WordPress para que el
// cliente los vea y edite. Única fuente de verdad = el código; nada se inventa.
//
//   node scripts/wordpress/build-seed.mjs
//
// Qué NO se siembra a propósito:
//  - `year` y `pages` de las obras: el cliente aún no los aportó y deben quedar vacíos.
//  - `nav_items`: el menú aprobado ya es el valor por defecto del código; sembrarlo solo
//    duplicaría lo que el cliente no necesita tocar (su orden exige aprobación).
//  - Las muestras (p1–p6, artículos, podcasts, multimedia, reseñas ficticias).
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createJiti } from 'jiti'
import { parseFrontmatter } from './frontmatter.mjs'

const jiti = createJiti(import.meta.url)
const { DEFAULT_SITE_CONTENT: site } = await jiti.import('../../src/cms/site-content.ts')
const { PERMANENT_PUBLICATION_SLUGS, REVIEWS } = await jiti.import('../../src/data/constants.ts')

const OUT = 'wordpress-config/mu-plugins/ldg-seed-data.json'
const IMAGE_BASE = 'https://www.luisdiegoguillen.com'

// --- Ajustes del sitio (página `ajustes-del-sitio`): clave de meta → valor del código.
const settings = {
  site_name: site.siteName,
  roles: site.roles,
  tagline: site.tagline,
  email: site.email,
  license: site.license,
  home_hero_eyebrow: site.home.heroEyebrow,
  home_hero_title: site.home.heroTitle,
  home_hero_lead: site.home.heroLead,
  home_featured_title: site.home.heroFeaturedTitle,
  home_featured_slug: site.home.heroFeaturedSlug,
  home_image_label: site.home.heroImageLabel,
  home_articles_eyebrow: site.home.articlesEyebrow,
  home_publications_eyebrow: site.home.publicationsEyebrow,
  home_summa_eyebrow: site.home.summaEyebrow,
  home_summa_title: site.home.summaTitle,
  home_summa_lead: site.home.summaLead,
  home_podcasts_eyebrow: site.home.podcastsEyebrow,
  home_multimedia_eyebrow: site.home.multimediaEyebrow,
  home_newsletter_eyebrow: site.home.newsletterEyebrow,
  home_newsletter_title: site.home.newsletterTitle,
  home_newsletter_lead: site.home.newsletterLead,
  author_eyebrow: site.author.eyebrow,
  author_name: site.author.name,
  author_intro: site.author.intro,
  author_signature: site.author.signatureLabel,
  author_portrait_label: site.author.portraitLabel,
  author_articles_cta: site.author.articlesCta,
  author_publications_cta: site.author.publicationsCta,
  summa_eyebrow: site.summa.eyebrow,
  summa_title: site.summa.title,
  summa_intro: site.summa.intro,
  summa_areas: site.summa.areas.map(({ slug, title, desc }) => ({ slug, title, desc })),
  summa_resources_title: site.summa.resourcesTitle,
  footer_eyebrow: site.footer.eyebrow,
  footer_summary: site.footer.summary,
  footer_features: site.footer.features.map(({ label, to, icon }) => ({ label, to, icon })),
  footer_columns: site.footer.columns.map((column) => ({
    title: column.title,
    links: column.links.map(({ label, to }) => ({ label, to })),
  })),
  footer_subscribe_label: site.footer.subscribeLabel,
  footer_email_label: site.footer.emailLabel,
  footer_legal: site.footer.legal,
  contact_eyebrow: site.contact.eyebrow,
  contact_title: site.contact.title,
  contact_intro: site.contact.intro,
  contact_policy: site.contact.policy,
  policy_license: site.legal.license,
  policy_participation: site.legal.participation,
  policy_privacy: site.legal.privacy,
  ...Object.fromEntries(site.social.map((network) => [`social_${network.id}`, network.url])),
}

// --- Obras permanentes (frontmatter de su .mdx). Orden de creación: la más antigua
// primero, para que la más reciente quede primera en la REST (orden por fecha desc).
const publicationsDir = 'src/data/publications'
const frontmatters = await Promise.all(
  (await readdir(publicationsDir))
    .filter((name) => name.endsWith('.mdx'))
    .map(async (name) => parseFrontmatter(await readFile(join(publicationsDir, name), 'utf8'))),
)
const PUBLICATION_FIELDS = ['cat', 'genre', 'publisher', 'awards', 'backcover', 'review', 'buy_url']
const publications = [...PERMANENT_PUBLICATION_SLUGS].reverse().map((slug) => {
  const fm = frontmatters.find((f) => f.slug === slug)
  if (!fm) throw new Error(`No hay .mdx con slug "${slug}" en ${publicationsDir}`)
  const values = { ...fm, buy_url: fm.buyUrl }
  return {
    slug,
    title: fm.title,
    cover: fm.cover,
    // Solo los campos de contenido: `year` y `pages` nunca se envían.
    meta: Object.fromEntries(PUBLICATION_FIELDS.filter((key) => values[key]).map((key) => [key, values[key]])),
  }
})

// --- Reseñas reales de esas obras (las ficticias r1–r4 no llevan `pubSlug`).
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
function isoDate(label) {
  const match = label.match(/(\d{1,2}) de (\p{L}+) de (\d{4})/u)
  const month = match && MONTHS.indexOf(match[2].toLowerCase())
  if (!match || month < 0) throw new Error(`Fecha de reseña no reconocida: "${label}"`)
  return `${match[3]}-${String(month + 1).padStart(2, '0')}-${match[1].padStart(2, '0')}`
}
const reviews = REVIEWS.filter((r) => r.pubSlug && PERMANENT_PUBLICATION_SLUGS.includes(r.pubSlug)).map((r) => ({
  title: r.title,
  // La fecha real de la reseña como fecha de la entrada: ordena la lista igual que hoy (más reciente primero).
  date: isoDate(r.date),
  meta: {
    source: r.source,
    date_label: r.date,
    about: r.about,
    url: r.url,
    ...(r.by && { by: r.by }),
    ...(r.excerpt && { excerpt: r.excerpt }),
    pub_slug: r.pubSlug,
  },
}))

const seed = {
  imageBase: IMAGE_BASE,
  settings: { slug: 'ajustes-del-sitio', title: 'Ajustes del sitio', portrait: site.author.portrait, meta: settings },
  publications,
  reviews,
}

await writeFile(OUT, `${JSON.stringify(seed, null, 2)}\n`)
console.log(
  `Escrito ${OUT}: ${Object.keys(settings).length} ajustes, ${publications.length} publicaciones, ${reviews.length} reseñas`,
)
