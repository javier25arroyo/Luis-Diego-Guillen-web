import { defineConfig } from 'astro/config'
import vercel from '@astrojs/vercel'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'

// Objetivo de despliegue:
//  - 'vercel' (por defecto): SSR/híbrido con el adaptador de Vercel.
//  - 'pages': sitio estático (SSG) para GitHub Pages (spike de BKL-05).
const target = process.env.DEPLOY_TARGET ?? 'vercel'
const isPages = target === 'pages'

// En GitHub Pages a nivel de proyecto la URL es <usuario>.github.io/<repo>/,
// por eso hace falta un base path. Configurable por si se usa dominio propio.
const pagesBase = process.env.PAGES_BASE ?? '/Luis-Diego-Guillen-web'
const pagesSite = process.env.PAGES_SITE ?? 'https://javier25arroyo.github.io'
const vercelSite = process.env.SITE_URL ?? 'https://luisdiegoguillen.com'

// https://astro.build/config
export default defineConfig({
  site: isPages ? pagesSite : vercelSite,
  base: isPages ? pagesBase : undefined,
  output: isPages ? 'static' : 'server',
  adapter: isPages ? undefined : vercel(),
  integrations: [mdx(), sitemap()],
  vite: {
    plugins: [tailwindcss()],
    // Bandera inlineada para el código de las rutas (prerender condicional).
    define: { 'import.meta.env.PAGES': JSON.stringify(isPages) },
  },
})
