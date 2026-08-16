# Despliegue del frontend en Cloudflare Workers

Esta es la guía operativa para publicar el frontend (Astro SSR, adaptador
`@astrojs/cloudflare`) en Cloudflare Workers — la única plataforma de
producción del frontend (decisión cerrada `BKL-01`, ver `BACKLOG_DESPLIEGUE.md`
y `HOSTING.md`). HostGator **no** aloja el frontend: solo aloja el CMS
WordPress headless en `cms.luisdiegoguillen.com` (ver
`docs/guia-wordpress-hostgator.md`).

## 1. Requisitos

- Node.js 22.x y `pnpm` 11 (ver `package.json` → `engines`/`packageManager`).
- Una cuenta de Cloudflare con acceso a **Workers & Pages**.
- Permiso para gestionar la zona DNS de `luisdiegoguillen.com` en Cloudflare
  (necesario más adelante para el dominio personalizado y el corte de `BKL-09`;
  no es necesario para el primer deploy de prueba en `*.workers.dev`).
- `wrangler` ya está en `devDependencies` (`^4.115.0`); no se instala aparte.

## 2. Variables de entorno: build-time, no secrets de Worker

Las variables `VITE_CMS` y `VITE_WORDPRESS_API_URL` (ver `.env.example`) las
lee **Vite en tiempo de build**, no el runtime del Worker. Esto significa:

- No se configuran con `wrangler secret put`.
- Deben existir en el entorno donde se ejecuta `pnpm run build:cloudflare`
  (tu máquina o el runner de CI), **antes** de compilar.
- Un build hecho con `VITE_CMS=mdx` publica el sitio con el contenido de
  muestra de `src/data/`, aunque el Worker esté "en producción". Verifica
  siempre qué valor tenía `VITE_CMS` en el build que vas a desplegar.

Configuración de producción objetivo (una vez WordPress esté listo en
HostGator, ver `BKL-03`/`BKL-04`):

```bash
VITE_CMS=wordpress
VITE_WORDPRESS_API_URL=https://cms.luisdiegoguillen.com/wp-json/wp/v2
SITE_URL=https://www.luisdiegoguillen.com
```

`SITE_URL` alimenta `site` en `astro.config.mjs` (usado por `@astrojs/sitemap`
y las URLs absolutas de `SeoMeta`); sin ella, el build cae a
`https://luisdiegoguillen.com` por defecto.

No hay hoy ningún secreto real que el Worker necesite en runtime (la REST API
de WordPress que consume es pública y de solo lectura). Si en el futuro se
agrega algo sensible (por ejemplo una API key de terceros), eso sí va con
`wrangler secret put <NOMBRE>`, nunca en el código ni en `wrangler.jsonc`.

## 3. Primer deploy manual (verificación en `*.workers.dev`)

Este flujo sirve para comprobar que el Worker se publica y responde, antes de
conectar el dominio personalizado.

```bash
pnpm install
wrangler login          # abre el navegador para autenticar la cuenta de Cloudflare
pnpm run build:cloudflare
wrangler deploy
```

`wrangler deploy` imprime la URL pública temporal, algo como
`https://luis-diego-guillen.<tu-subdominio>.workers.dev` (el nombre del Worker
es `luis-diego-guillen`, definido en `wrangler.jsonc`). Ábrela y verifica:

- La portada carga con contenido (revisa si es el de muestra o el real, según
  la sección 2).
- Las rutas de navegación (`/autor`, `/articulos`, `/publicaciones`,
  `/podcasts`, `/multimedia`, `/resenas`, `/summa`, `/contacto`) responden.
- Una ruta con slug inexistente (por ejemplo `/articulos/no-existe`) devuelve
  404 real, no un 200 en blanco.

Para previsualizar localmente sin publicar, usa `pnpm run preview:cloudflare`
(`wrangler dev`) en vez de `wrangler deploy`.

## 4. Publicar el resultado de un build específico

`pnpm run deploy:cloudflare` es el atajo de `build:cloudflare` + `wrangler
deploy` (ver `package.json`). Úsalo cuando quieras compilar y publicar en un
solo paso con las variables de entorno ya exportadas en la sesión de shell.

## 5. Dominio personalizado (`www.luisdiegoguillen.com`)

Requiere que la zona `luisdiegoguillen.com` ya esté en Cloudflare (`BKL-09`).
No actives esto hasta completar esa migración de DNS — hacerlo antes puede
dejar el dominio apuntando a un Worker sin contenido real.

1. Cloudflare Dashboard → **Workers & Pages** → `luis-diego-guillen` →
   **Settings** → **Domains & Routes** → **Add Custom Domain**.
2. Escribe `www.luisdiegoguillen.com` y confirma. Cloudflare crea el registro
   DNS proxied automáticamente dentro de la misma zona.
3. Configura el apex (`luisdiegoguillen.com`) como redirección permanente
   (301) a `www` — con una **Redirect Rule** o un **Bulk Redirect** en el
   mismo dashboard, no con un segundo Worker.
4. Verifica HTTPS activo y sin contenido mixto en `www.luisdiegoguillen.com`.

## 6. Cache Rule en el borde para HTML y `/wp-json/*`

El código ya envía las cabeceras necesarias para cachear en el borde de
Cloudflare sin retener publicaciones nuevas indefinidamente (criterio de
`BKL-06`):

- `src/middleware.ts` fija `cache-control: public, max-age=0, s-maxage=300,
  stale-while-revalidate=3600` en toda respuesta HTML sin cabecera propia.
- `src/pages/wp-json/[...path].ts` (el proxy same-origin de la REST API)
  fija la misma cabecera en sus respuestas.

Por defecto, Cloudflare **no cachea automáticamente las respuestas de un
Worker** aunque traigan `Cache-Control` — hace falta una Cache Rule que
declare esas rutas elegibles para caché de borde. Esto solo se puede
configurar una vez el dominio está en la zona de Cloudflare (después de la
sección 5, o durante el corte de `BKL-09`):

1. Cloudflare Dashboard → selecciona la zona `luisdiegoguillen.com` →
   **Caching** → **Cache Rules** → **Create rule**.
2. Nombre: `HTML y wp-json — respetar origin`.
3. Condición: `(http.host eq "www.luisdiegoguillen.com")` (ajusta si también
   quieres cubrir el apex u otros subdominios servidos por el mismo Worker).
4. **Cache eligibility**: `Eligible for cache`.
5. **Edge TTL**: `Respect origin TTL header` (así el borde usa el
   `s-maxage=300` que ya envían `middleware.ts` y el proxy `wp-json`, en vez
   de un TTL fijo del dashboard).
6. Guarda y despliega la regla.

Verificación: pide dos veces seguidas una misma ruta HTML o `/wp-json/...` y
revisa la cabecera de respuesta `cf-cache-status` — debe pasar de `MISS` (o
`DYNAMIC`) a `HIT` en la segunda petición dentro de la ventana de 5 minutos.

## 7. Publicar mediante tag (`vX.Y.Z`)

El repo ya sigue el flujo descrito en
`docs/superpowers/specs/2026-07-19-production-release-workflow-design.md`:
un tag `vMAJOR.MINOR.PATCH` sobre un commit de `main` dispara
`.github/workflows/release.yml`.

**Importante:** hoy ese workflow **valida y compila** (`pnpm test` +
`pnpm build`), pero **no publica en Cloudflare** — no hay ningún paso de
`wrangler deploy` en `release.yml`. Publicar un tag deja un build validado,
no un sitio actualizado. Hasta que se complete `BKL-15` (ver
`BACKLOG_DESPLIEGUE.md`), el deploy real sigue siendo manual con los comandos
de la sección 3, ejecutados desde el commit del tag:

```bash
git fetch origin --tags
git checkout vX.Y.Z
pnpm install --frozen-lockfile
VITE_CMS=wordpress VITE_WORDPRESS_API_URL=https://cms.luisdiegoguillen.com/wp-json/wp/v2 pnpm run deploy:cloudflare
```

### Cómo automatizar este paso en CI (pendiente, `BKL-15`)

Cuando se decida automatizarlo, el cambio es acotado:

1. Cloudflare Dashboard → **My Profile** → **API Tokens** → crear un token
   con permiso `Workers Scripts:Edit` acotado a la cuenta y zona del
   proyecto (no uses el Global API Key).
2. Agregar `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` como secrets del
   repositorio en GitHub (Settings → Secrets and variables → Actions).
3. Agregar `VITE_CMS`, `VITE_WORDPRESS_API_URL` y `SITE_URL` de producción
   como secrets o variables del repositorio (no son sensibles, pero deben
   quedar fijas para todo build de release).
4. Añadir un paso final a `release.yml`, después de "Compilar", usando
   `cloudflare/wrangler-action@v3` con `command: deploy` y los secrets
   anteriores como `env`.
5. Probar con un tag de parche siguiendo el mismo protocolo de confirmación
   usado en `docs/superpowers/plans/2026-07-23-cicd-github-actions.md`
   (Task 3): cualquier push de tag a `origin` es una acción visible en el
   repositorio compartido y requiere confirmación explícita antes de
   ejecutarse.

Este paso queda fuera de esta guía porque requiere credenciales reales de la
cuenta de Cloudflare que el equipo de despliegue debe generar y aprobar.

## 8. Rollback

```bash
wrangler deployments list      # lista los últimos deploys del Worker con su ID
wrangler rollback [deployment-id]   # sin ID, revierte al deploy anterior
```

El rollback con `wrangler` es casi instantáneo porque no recompila: vuelve a
servir un artefacto ya publicado. Para un rollback "con historial" (por
ejemplo tras un hotfix), la alternativa es volver a desplegar el tag estable
anterior siguiendo la sección 7.

## 9. Checklist de smoke test post-deploy

- [ ] Portada carga y muestra el contenido esperado (real, no de muestra).
- [ ] Las 9 rutas del menú principal responden (`NAV` en
      `src/data/constants.ts`).
- [ ] El detalle por slug de un artículo, una publicación, un podcast y una
      pieza de multimedia carga correctamente.
- [ ] Una ruta inexistente devuelve 404 real.
- [ ] `/robots.txt` y `/sitemap-index.xml` responden.
- [ ] Metadatos SEO/Open Graph muestran el dominio de producción, no
      `localhost` ni `*.workers.dev`.
- [ ] Vista móvil revisada.
- [ ] Si `VITE_CMS=wordpress`: los formularios, imágenes destacadas y
      campos ACF de una pieza publicada en WordPress se ven bien (ver
      `docs/wordpress/migration-checklist.md`).

## 10. Referencias rápidas

- Config del Worker: `wrangler.jsonc`
- Config de Astro / adaptador: `astro.config.mjs`
- Scripts de build/deploy: `package.json` (`build:cloudflare`,
  `preview:cloudflare`, `deploy:cloudflare`)
- Variables de entorno: `.env.example`
- Backlog completo de la migración de hosting: `BACKLOG_DESPLIEGUE.md`
- Despliegue de WordPress en HostGator: `docs/guia-wordpress-hostgator.md`
- Flujo de ramas, versiones y tags: `MIGRATION_ASTRO.md` no lo cubre — ver
  `docs/superpowers/specs/2026-07-19-production-release-workflow-design.md`
- GitHub Pages fue evaluado y descartado como plataforma de frontend — ver
  `SPIKE_GITHUB_PAGES.md` y `BKL-05`.
