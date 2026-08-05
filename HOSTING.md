# Hosting: Cloudflare Workers

El frontend (Astro SSR) se despliega en **Cloudflare Workers** con el
adaptador `@astrojs/cloudflare`. Es la única plataforma de producción; ver
guía completa en `DEPLOY_CLOUDFLARE.md`.

GitHub Pages fue evaluado como alternativa estática (`BKL-05`) y descartado
por falta de SSR y proxy nativo para la REST API de WordPress — decisión
cerrada, ver `BACKLOG_DESPLIEGUE.md` y el reporte del spike en
`SPIKE_GITHUB_PAGES.md`. El código de esa ruta (workflow, `getStaticPaths`
condicional, base path) ya fue retirado del repositorio.

## Comandos

```bash
pnpm build
pnpm run preview:cloudflare
pnpm run deploy:cloudflare
```

`pnpm check` y `pnpm test` no dependen del destino de despliegue.
