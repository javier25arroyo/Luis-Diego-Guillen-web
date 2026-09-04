import { defineConfig } from 'astro/config'
import cloudflare from '@astrojs/cloudflare'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'

// Despliegue: SSR/híbrido en Cloudflare Workers (adaptador @astrojs/cloudflare).
// GitHub Pages fue evaluado como alternativa (BKL-05) y descartado — ver
// BACKLOG_DESPLIEGUE.md.
const siteUrl = process.env.SITE_URL ?? 'https://luisdiegoguillen.com'

// https://astro.build/config
export default defineConfig({
  site: siteUrl,
  output: 'server',
  adapter: cloudflare(),
  integrations: [
    mdx(),
    // El sitemap emite la misma forma sin barra final que el canonical y los
    // enlaces internos, para no dar señales contradictorias a los buscadores.
    // La raíz (`${siteUrl}/`) se conserva con barra.
    sitemap({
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
  },
})
