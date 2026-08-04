import { defineConfig } from 'astro/config'
import vercel from '@astrojs/vercel'
import cloudflare from '@astrojs/cloudflare'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'

// Objetivo de despliegue:
//  - 'vercel' (por defecto): SSR/híbrido con el adaptador de Vercel.
//  - 'cloudflare': SSR/híbrido con el adaptador de Cloudflare Workers.
//  - 'pages': sitio estático (SSG) para GitHub Pages (spike de BKL-05).
const target = process.env.DEPLOY_TARGET ?? 'vercel'
const isPages = target === 'pages'
const isCloudflare = target === 'cloudflare'

// En GitHub Pages a nivel de proyecto la URL es <usuario>.github.io/<repo>/,
// por eso hace falta un base path. Configurable por si se usa dominio propio.
const pagesBase = process.env.PAGES_BASE ?? '/Luis-Diego-Guillen-web'
const pagesSite = process.env.PAGES_SITE ?? 'https://javier25arroyo.github.io'
const vercelSite = process.env.SITE_URL ?? 'https://luisdiegoguillen.com'

function resolveAdapter() {
  if (isPages) return undefined
  if (isCloudflare) return cloudflare()
  return vercel()
}

// https://astro.build/config
export default defineConfig({
  site: isPages ? pagesSite : vercelSite,
  base: isPages ? pagesBase : undefined,
  output: isPages ? 'static' : 'server',
  adapter: resolveAdapter(),
  integrations: [mdx(), sitemap()],
  vite: {
    // Tailwind v4 se procesa vía PostCSS (postcss.config.mjs), no con el plugin
    // de Vite: el plugin nativo de rolldown (Astro 6 / Vite 8) es incompatible
    // y rompe el build con "Missing field `tsconfigPaths`" (withastro/astro#16542).
    // Bandera inlineada para el código de las rutas (prerender condicional).
    define: { 'import.meta.env.PAGES': JSON.stringify(isPages) },
  },
})
