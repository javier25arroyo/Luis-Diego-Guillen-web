import { defineConfig } from 'astro/config'
import cloudflare from '@astrojs/cloudflare'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'

// Despliegue: SSR/híbrido en Cloudflare Workers (adaptador @astrojs/cloudflare).
// GitHub Pages fue evaluado como alternativa (BKL-05) y descartado — ver
// BACKLOG_DESPLIEGUE.md.
// El dominio canónico real es el que sirve producción y el que Google tiene
// indexado: www. Si el default fuera sin www, un build al que se le olvide la
// variable SITE_URL emitiría canonicals y sitemap sin www, contradiciendo al
// servidor y partiendo en dos las señales de una marca que ya es débil.
const siteUrl = process.env.SITE_URL ?? 'https://www.luisdiegoguillen.com'

// URLs del WordPress anterior que Google mantiene indexadas y que hoy morían en
// 404 (verificado con `site:luisdiegoguillen.com` el 2026-09-05: de ~44 URLs
// indexadas, solo la home y /autor pertenecían al sitio nuevo). Un 404 tira a la
// basura la señal que esas URLs acumularon desde 2017, justo la que sostiene las
// búsquedas por el nombre del autor.
//
// Solo se redirige donde existe un equivalente real. Los ensayos, las reseñas de
// obras ajenas, las entrevistas y las notas de eventos del sitio viejo NO se
// listan aquí: mandarlos a /articulos o a la home sería un soft 404 que Google
// descarta igual. Cuando el cliente republica uno como artículo con el mismo
// slug, src/middleware.ts lo redirige solo (`legacyArticleRedirect`); mientras
// tanto, 404.
const LEGACY_REDIRECTS = {
  // Biografía: son las que responden "quién es Luis Diego Guillén".
  '/acerca-del-autor': '/autor',
  '/luis-diego-guillen': '/autor',

  // Páginas fijas del tema anterior (sitemap de 2023 archivado en Wayback).
  '/inicio': '/',
  '/contactenos': '/contacto',
  '/suscribase-aqui': '/suscribase',
  '/sitemap.html': '/mapa',

  // Índices de obra del tema anterior.
  '/books': '/publicaciones',
  '/obra-literaria': '/publicaciones',
  '/obra_literaria/novelas': '/publicaciones',
  '/obra_literaria/cuentos': '/publicaciones',
  '/obra_literaria/colaboraciones': '/publicaciones',
  '/obra_literaria/articulos-academicos': '/publicaciones',
  '/html-sitemap': '/mapa',

  // «La alquimia de la Bestia»: ficha de la obra, sus premios y su cobertura.
  '/la-alquimia-de-la-bestia': '/publicaciones/la-alquimia-de-la-bestia',
  '/libro/la-alquimia-de-la-bestia': '/publicaciones/la-alquimia-de-la-bestia',
  '/apostillas-a-la-alquimia-de-la-bestia': '/publicaciones/la-alquimia-de-la-bestia',
  '/presentacion-oficial-de-la-alquimia-de-la-bestia': '/publicaciones/la-alquimia-de-la-bestia',
  '/premio-nacional-aquileo-echeverria-para-la-alquimia-de-la-bestia':
    '/publicaciones/la-alquimia-de-la-bestia',
  // El slug original traía el typo "concension"; se respeta tal cual está indexado.
  '/concension-del-premio-nacional-de-literatura-aquileo-j-echeverria-categoria-novela':
    '/publicaciones/la-alquimia-de-la-bestia',
  '/estos-son-los-ganadores-de-los-premios-nacionales-de-cultura-2016':
    '/publicaciones/la-alquimia-de-la-bestia',
  '/premio-academia-de-la-lengua-costa-rica-2017-literofilia':
    '/publicaciones/la-alquimia-de-la-bestia',
  '/concesion-del-premio-academia-costarricense-de-la-lengua-2017-asociacion-de-academias-de-la-lengua-espanola':
    '/publicaciones/la-alquimia-de-la-bestia',
  '/resena-de-la-alquimia-de-la-bestia-un-relato-insolito-rafael-angel-herra-suplemento-ancora-periodico-la-nacion':
    '/publicaciones/la-alquimia-de-la-bestia',
  '/periodico-cartago-al-dia-en-la-alquimia-de-la-bestia-la-historia-colonial-cobra-vida-en-ficcion':
    '/publicaciones/la-alquimia-de-la-bestia',
}

// https://astro.build/config
export default defineConfig({
  site: siteUrl,
  output: 'server',
  adapter: cloudflare(),
  // Imágenes de WordPress transformadas en /_image (src/components/ContentImage.astro).
  image: {
    remotePatterns: [{ protocol: 'https', hostname: 'cms.luisdiegoguillen.com', pathname: '/wp-content/uploads/**' }],
  },
  redirects: Object.fromEntries(
    Object.entries(LEGACY_REDIRECTS).map(([from, to]) => [from, { status: 301, destination: to }]),
  ),
  // El CSS va dentro del HTML: Microsoft Clarity vuelve a pedir el archivo de
  // la visita grabada, y cada deploy borra el anterior (/_astro/*.css con hash),
  // así que los mapas térmicos y las grabaciones salían sin estilos.
  build: { inlineStylesheets: 'always' },
  integrations: [
    mdx(),
    // El sitemap emite la misma forma sin barra final que el canonical y los
    // enlaces internos, para no dar señales contradictorias a los buscadores.
    // La raíz (`${siteUrl}/`) se conserva con barra.
    sitemap({
      // Las fichas (artículos, publicaciones, Summa, recursos…) se renderizan
      // en SSR y salen en src/pages/sitemap-content.xml.ts. Incluido en el
      // índice: Search Console solo tiene enviado sitemap-index.xml y no lo veía.
      customSitemaps: [`${siteUrl}/sitemap-content.xml`],
      serialize(item) {
        if (item.url !== `${siteUrl}/`) item.url = item.url.replace(/\/$/, '')
        return item
      },
    }),
  ],
  vite: {
    // Tailwind v4 se procesa vía PostCSS (postcss.config.mjs), no con el plugin
    // de Vite: el plugin nativo de rolldown (Astro 6 / Vite 8) es incompatible
    // y rompe el build con "Missing field `tsconfigPaths`" (withastro/astro#16542).
    define: {
      // Parte de la clave de la caché de borde (src/middleware.ts): cada build
      // empieza con la caché vacía.
      __BUILD_ID__: JSON.stringify(Date.now().toString(36)),
    },
  },
})
