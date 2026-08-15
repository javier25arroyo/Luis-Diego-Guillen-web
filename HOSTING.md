# Hosting: Cloudflare Workers

El frontend (Astro SSR) se despliega en **Cloudflare Workers** con el
adaptador `@astrojs/cloudflare`. Es la única plataforma de producción; ver
guía completa y checklist de smoke test en `DEPLOY_CLOUDFLARE.md`.

HostGator no aloja el frontend en ningún escenario: aloja únicamente el CMS
WordPress headless en el subdominio `cms.luisdiegoguillen.com`, ver
`docs/guia-wordpress-hostgator.md`.

GitHub Pages fue evaluado como alternativa estática (`BKL-05`) y descartado
por falta de SSR y proxy nativo para la REST API de WordPress — decisión
cerrada, ver `BACKLOG_DESPLIEGUE.md` y el reporte del spike en
`SPIKE_GITHUB_PAGES.md`. El código de esa ruta (workflow, `getStaticPaths`
condicional, base path) ya fue retirado del repositorio.

## Comandos locales

```bash
pnpm build
pnpm run preview:cloudflare
pnpm run deploy:cloudflare
```

`pnpm check` y `pnpm test` no dependen del destino de despliegue.

## Publicar en producción, paso a paso

1. Verificar que `main` está actualizado y que `pnpm test` y `pnpm build`
   pasan localmente.
2. Exportar las variables de entorno de producción (ver `DEPLOY_CLOUDFLARE.md`
   sección 2 — son variables de build, no secrets de Worker):
   ```bash
   export VITE_CMS=wordpress
   export VITE_WORDPRESS_API_URL=https://cms.luisdiegoguillen.com/wp-json/wp/v2
   export SITE_URL=https://www.luisdiegoguillen.com
   ```
3. `pnpm run deploy:cloudflare` (equivale a `build:cloudflare` + `wrangler deploy`).
4. Correr el checklist de smoke test de `DEPLOY_CLOUDFLARE.md` sección 9.

Si el sitio usa WordPress (`VITE_CMS=wordpress`), recuerda además activar la
Cache Rule de borde descrita en `DEPLOY_CLOUDFLARE.md` sección 6 — sin ella,
Cloudflare no cachea las respuestas del Worker aunque el código ya envíe las
cabeceras correctas.

**El release por tag (`vX.Y.Z`) todavía no despliega automáticamente.**
`.github/workflows/release.yml` valida y compila cada tag, pero el paso de
`wrangler deploy` no está conectado — ver `BKL-15` en `BACKLOG_DESPLIEGUE.md`
y la sección 7 de `DEPLOY_CLOUDFLARE.md` para el procedimiento manual
equivalente y cómo automatizarlo.
