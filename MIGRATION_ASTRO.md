# Migración a Astro (SSR/híbrido en Cloudflare)

El sitio pasó de ser una **SPA de React + Vite + React Router** a **Astro con
renderizado en el servidor (SSR) sobre Cloudflare Workers**. El motivo principal es el SEO:
antes el contenido no estaba en el HTML inicial (dependía de JavaScript); ahora
cada ruta devuelve HTML real generado en el servidor, con el contenido dentro.

## Qué cambió

- **Framework**: React SPA → Astro (`.astro`). Ya no hay React en el bundle.
- **Render**: `output: 'server'` + adaptador `@astrojs/cloudflare` (ver `astro.config.mjs`).
  Cada visita se renderiza en el servidor, así el contenido publicado en
  WordPress aparece sin recompilar el sitio.
- **Rutas**: React Router → sistema de archivos de Astro en `src/pages/`
  (incluye rutas dinámicas `articulos/[slug].astro`, `publicaciones/[slug].astro`,
  `podcasts/[slug].astro`, `multimedia/[slug].astro`). Los slugs inexistentes
  devuelven **404** real.
- **Interactividad**: tema claro/oscuro, menú móvil, carrusel, reveal on scroll,
  formularios (demo) y filtros/paginación se reimplementaron como pequeños
  scripts vanilla, sin islas de React.
- **Capa de contenido**: se conservó intacta la abstracción `ContentRepository`
  con los adaptadores `MdxAdapter` y `WordPressAdapter` (ahora en `src/cms/`,
  antes `src/content/` — renombrada para no chocar con las *content collections*
  de Astro). Se sigue seleccionando la fuente con `VITE_CMS`.

## Comandos

| Antes            | Ahora            |
| ---------------- | ---------------- |
| `pnpm dev`       | `pnpm dev`       |
| `pnpm build`     | `pnpm build`     |
| —                | `pnpm check` (type check de Astro) |
| `pnpm test`      | `pnpm test` (vitest, sin cambios) |

`pnpm build` genera la salida para el adaptador de Cloudflare (ya no `dist/`
estático). `pnpm run deploy:cloudflare` publica con `wrangler`.

## WordPress en SSR (importante para el despliegue)

En la SPA, la consulta a WordPress ocurría en el navegador con una ruta
relativa (`/wp-json/...`) y un proxy. En SSR la consulta ocurre en el
**servidor**, por lo que `VITE_WORDPRESS_API_URL` debe ser una **URL absoluta**
al CMS. Esto además elimina la necesidad de exponer CORS al navegador.

```bash
VITE_CMS=wordpress
VITE_WORDPRESS_API_URL=https://cms.luisdiegoguillen.com/wp-json/wp/v2
```

Con `VITE_CMS=mdx` (valor por defecto) el sitio usa el contenido local de
`src/data/**/*.mdx`, útil para desarrollo y para el contenido de ejemplo.

## Comportamiento preservado

La migración es fiel al diseño y comportamiento actuales. Nota: el detalle de
artículos y multimedia muestra el `excerpt` cuando la fuente es MDX (el
`MdxAdapter` no expone el cuerpo), igual que antes; con WordPress se muestra el
cuerpo HTML (`content.rendered`).
