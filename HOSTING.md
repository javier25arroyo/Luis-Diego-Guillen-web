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

## Correo del dominio

`info@luisdiegoguillen.com` (y cualquier otra cuenta `@luisdiegoguillen.com`)
corre en **Microsoft 365 / Exchange Online**, confirmado por consulta DNS
pública el 2026-08-31:

```
MX  luisdiegoguillen.com → luisdiegoguillen-com.mail.protection.outlook.com
TXT (SPF) → v=spf1 include:spf.protection.outlook.com -all
```

Esto es **independiente de HostGator y de Cloudflare** — ni uno ni otro alojan
ese buzón. No confundir con el relay de correo saliente que usa
`src/pages/api/contact.ts`: ese relay (WordPress en `cms.luisdiegoguillen.com`,
ver `wordpress-config/mu-plugins/contact-relay.php`) solo permite que el
formulario web *envíe* correo saliente (remitente
`formulario@cms.luisdiegoguillen.com`) hacia `info@luisdiegoguillen.com`; no
crea, aloja ni afecta ese buzón. El cliente lee su correo con Outlook
(escritorio) o en https://outlook.office.com — no existe webmail de cPanel
funcional para esta cuenta.

**Por qué no se usa Cloudflare Email Sending:** onboardear un dominio propio
para poder enviar correo con él exige el plan Workers Paid (verificado
2026-09-03) — ver `GUIA_CORTE_PRODUCCION.md` §4.2. El remitente del relay usa
el subdominio `cms.luisdiegoguillen.com` (no la raíz) justamente para no
chocar con el SPF estricto (`-all`) que la raíz ya tiene por Microsoft 365.

## Comandos locales

```bash
pnpm build
pnpm run preview:cloudflare
pnpm run deploy:cloudflare
```

`pnpm check` y `pnpm test` no dependen del destino de despliegue.

## Publicar en producción, paso a paso

Ruta recomendada hoy: ejecutar manualmente el workflow **Deploy Cloudflare** en
GitHub Actions (`.github/workflows/deploy.yml`). El repositorio ya tiene
configuradas las variables `VITE_CMS`, `VITE_WORDPRESS_API_URL`,
`VITE_TURNSTILE_SITEKEY` y `SITE_URL`, más los secrets
`CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`.

1. Verificar que `main` contiene el commit que se quiere publicar.
2. GitHub → Actions → **Deploy Cloudflare** → **Run workflow** → rama `main`.
3. Confirmar que los pasos `pnpm test`, `pnpm run build:cloudflare` y
   `pnpm exec wrangler deploy` terminan en verde.
4. Correr el checklist de smoke test de `DEPLOY_CLOUDFLARE.md` sección 10.

Ruta local equivalente, cuando se necesita publicar desde una máquina con
`wrangler login` activo:

```bash
export VITE_CMS=wordpress
export VITE_WORDPRESS_API_URL=https://cms.luisdiegoguillen.com/wp-json/wp/v2
export VITE_TURNSTILE_SITEKEY=<sitekey publica de Turnstile>
export SITE_URL=https://www.luisdiegoguillen.com
pnpm run deploy:cloudflare
```
Si el sitio usa WordPress (`VITE_CMS=wordpress`), recuerda además activar la
Cache Rule de borde descrita en `DEPLOY_CLOUDFLARE.md` sección 6 — sin ella,
Cloudflare no cachea las respuestas del Worker aunque el código ya envíe las
cabeceras correctas.

**El release por tag (`vX.Y.Z`) todavía no despliega automáticamente.**
`.github/workflows/release.yml` valida y compila cada tag, pero el deploy real
se promueve con el workflow manual **Deploy Cloudflare** o con la ruta local
anterior — ver `BKL-15` en `BACKLOG_DESPLIEGUE.md` y la sección 7 de
`DEPLOY_CLOUDFLARE.md`.
