import { defineConfig } from 'astro/config'
import vercel from '@astrojs/vercel'
import mdx from '@astrojs/mdx'
import tailwindcss from '@tailwindcss/vite'

// https://astro.build/config
export default defineConfig({
  // SSR/híbrido: cada ruta se renderiza en el servidor (Vercel), así el
  // contenido publicado en WordPress aparece sin recompilar el sitio.
  output: 'server',
  adapter: vercel(),
  integrations: [mdx()],
  vite: {
    plugins: [tailwindcss()],
  },
})
