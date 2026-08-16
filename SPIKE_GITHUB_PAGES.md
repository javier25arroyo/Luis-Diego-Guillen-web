# Spike: viabilidad de GitHub Pages (BKL-05)

> **Estado: cerrado, no adoptado.** Este documento es el registro histórico
> del resultado del spike, no una guía vigente. El código que describe
> (`DEPLOY_TARGET=pages`, `getStaticPaths()` condicional,
> `.github/workflows/deploy-pages.yml`, `withBase()` con base path) **ya fue
> retirado del repositorio** una vez se cerró la decisión a favor de
> Cloudflare Workers — ver `HOSTING.md` y `BKL-05`/`BKL-01` en
> `BACKLOG_DESPLIEGUE.md`. Para desplegar hoy, usa `DEPLOY_CLOUDFLARE.md`.

Prueba aislada para decidir con evidencia si **GitHub Pages** puede sustituir a
**Cloudflare Workers** como hosting del frontend. No afecta `www` ni el
despliegue de producción; se publica en un entorno de Pages de prueba.

## Enfoque

El sitio es Astro. Este spike lo construye en **estático (SSG)**: el contenido
se obtiene en **tiempo de build** y se hornea a HTML. El mismo código sigue
soportando **Cloudflare SSR** por defecto; el modo estático se activa con
`DEPLOY_TARGET=pages`.

- `astro.config.mjs`: con `DEPLOY_TARGET=pages` usa `output: 'static'`, sin
  adaptador, con `base` (`/Luis-Diego-Guillen-web`) y `site`.
- Rutas dinámicas (`articulos/[slug]`, etc.): añaden `getStaticPaths()` para
  enumerar los slugs en build.
- Enlaces internos: helper `withBase()` (`src/lib/base.ts`) que antepone el base
  path. Es **no-op en Cloudflare** (BASE_URL `/`), así que no rompe esa ruta.
- Workflow: `.github/workflows/deploy-pages.yml` construye y publica en Pages.

## Cómo ejecutarlo

1. En **Settings → Pages**, elegir **Source = "GitHub Actions"** (una sola vez).
2. Lanzar el workflow **"Spike GitHub Pages (BKL-05)"** (manual o al hacer push
   a la rama del spike).
3. Abrir la URL publicada: `https://javier25arroyo.github.io/Luis-Diego-Guillen-web/`.

Build local equivalente:

```bash
DEPLOY_TARGET=pages PAGES_BASE=/Luis-Diego-Guillen-web pnpm build
# salida estática en dist/
```

## Resultado frente a los criterios de BKL-05

| Criterio | Resultado |
| --- | --- |
| Workflow genera el sitio con `pnpm build` y publica en Pages de prueba | ✅ `.github/workflows/deploy-pages.yml` |
| Carga directa y recarga de `/autor` y `/articulos/…` sin 404 ni hash | ✅ HTML estático con URLs limpias (`/autor/index.html`, etc.), sin hash-routing |
| Probar un dominio de preview sin afectar `www` | ✅ URL `*.github.io/Luis-Diego-Guillen-web/` (aislada de `www`) |
| Conexión a WordPress con URL absoluta | ⚠️ En SSG el contenido se obtiene **en build** (sin CORS). El spike usa MDX local; para probar contra WordPress real hace falta el CMS de **BKL-03** y `VITE_CMS=wordpress` + URL absoluta |
| Si algo falla, documentarlo y Cloudflare queda aprobado | ✅ Ver limitaciones abajo |

Verificado en el build estático: se generan **32 páginas** (todas las rutas +
detalles por slug), con `404.html`, y **todos** los enlaces internos y assets
llevan el prefijo `/Luis-Diego-Guillen-web/` (navegación sin 404).

## Limitaciones encontradas (estático vs. SSR)

1. **Contenido no en vivo**: cada publicación en WordPress requiere **reconstruir**
   el sitio (workflow manual, programado con `schedule`, o disparado por webhook
   al publicar). En Cloudflare SSR el contenido aparece sin rebuild.
2. **Búsqueda `?q=` server-side no funciona en estático**: la página de artículos
   ignora la query en build y muestra todos; se podría añadir filtro en cliente.
   En Cloudflare SSR la búsqueda es server-side.
3. **Sin funciones de servidor**: no hay proxy `/wp-json` ni caché en el borde.
   En SSG el acceso a WordPress ocurre en build (en GitHub Actions).
4. **Base path**: en la URL de proyecto (`.../Luis-Diego-Guillen-web/`) hace falta
   base path. Con dominio propio se puede usar `PAGES_BASE=/`.

## Recomendación

GitHub Pages **es viable** para este sitio como **SSG**: mantiene el SEO (HTML
real), rutas limpias sin hash y despliegue gratuito por GitHub Actions. El
**coste** es operativo: contenido no en vivo (rebuild al publicar) y pérdida de
las funciones de servidor (búsqueda server-side, proxy, caché en el borde).

- Si se prioriza **coste cero y simplicidad** y se acepta reconstruir al publicar
  → **GitHub Pages** es adecuado.
- Si se prioriza **contenido en vivo** desde WordPress y funciones de servidor
  → **Cloudflare Workers** sigue siendo la mejor opción.

La decisión final corresponde a **BKL-01**. Este spike deja ambas rutas
construidas y comparables.
