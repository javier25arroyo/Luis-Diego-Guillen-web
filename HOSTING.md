# Hosting: una base de código, dos destinos (Cloudflare + GitHub Pages)

Este proyecto se puede desplegar en **dos plataformas** desde el **mismo
código**, sin duplicar nada. La variable `DEPLOY_TARGET` decide cuál:

| `DEPLOY_TARGET` | Modo Astro | Plataforma | Contenido |
| --- | --- | --- | --- |
| _(sin definir, por defecto)_ | `output: 'server'` + adaptador `@astrojs/cloudflare` | **Cloudflare Workers** | En vivo: cada visita consulta WordPress en el servidor |
| `pages` | `output: 'static'` | **GitHub Pages** | Se hornea en build; requiere reconstruir para ver contenido nuevo |

No son dos ramas de código distintas: es el **mismo repositorio**. `astro.config.mjs`
lee `DEPLOY_TARGET` y ajusta `output`, `adapter`, `base` y `site` en consecuencia.

## Por qué existen ambas rutas

- **Cloudflare Workers** (recomendado): SSR/híbrido, proxy `/wp-json/*` sin CORS,
  caché de frescura en el borde. Ver `wrangler.jsonc` y los scripts
  `build:cloudflare` / `preview:cloudflare` / `deploy:cloudflare` en `package.json`.
- **BKL-05** es el **spike de viabilidad de GitHub Pages**: build estático (SSG),
  con `getStaticPaths` en las rutas dinámicas y enlaces con base path. Ver
  `SPIKE_GITHUB_PAGES.md`.

Este documento fusiona ambos: explica cómo conviven en el mismo código y qué
piezas son exclusivas de cada plataforma.

## Piezas exclusivas de cada modo

| Pieza | Cloudflare (SSR) | GitHub Pages (estático) |
| --- | --- | --- |
| `src/pages/wp-json/[...path].ts` (proxy WordPress) | ✅ activo (`prerender` según `PAGES`) | ❌ excluido del build (0 páginas generadas) |
| `src/middleware.ts` (caché de frescura) | ✅ aplica a cada respuesta | ➖ no aplica (no hay servidor; el HTML ya está en disco) |
| `getStaticPaths()` en `articulos/publicaciones/podcasts/multimedia/[slug]` | Se usa igual: pre-renderiza esas rutas en build dentro del despliegue híbrido (más rápido, mismo resultado) | Imprescindible: sin esto no hay build estático |
| `src/lib/base.ts` (`withBase`) | No-op (`BASE_URL` es `/`) | Antepone `/Luis-Diego-Guillen-web` a los enlaces internos |
| Búsqueda `?q=` en `/articulos` | Server-side, exacta | Se ignora en build (limitación conocida, ver `SPIKE_GITHUB_PAGES.md`) |

La ruta del proxy usa un patrón para no romper el build estático:

```ts
// src/pages/wp-json/[...path].ts
export const prerender = import.meta.env.PAGES   // true en Pages, false en Cloudflare
export async function getStaticPaths() {
  return []   // en Pages: cero páginas generadas → la ruta queda excluida
}
```

Esto evita el error `NoAdapterInstalled` que ocurriría si una ruta con
`prerender = false` intentara compilarse sin adaptador de servidor.

## Comandos

```bash
# Cloudflare (por defecto)
pnpm build
pnpm run preview:cloudflare
pnpm run deploy:cloudflare

# GitHub Pages (spike)
DEPLOY_TARGET=pages PAGES_BASE=/Luis-Diego-Guillen-web pnpm build
```

`pnpm check` y `pnpm test` no dependen del destino y se ejecutan igual en ambos casos.

## Decisión pendiente (BKL-01)

Cuál plataforma queda como **oficial** para producción sigue siendo una
decisión de negocio (BKL-01), no técnica: ambas rutas están construidas,
verificadas y son comparables. Ver la tabla de trade-offs en
`SPIKE_GITHUB_PAGES.md` § Recomendación.
