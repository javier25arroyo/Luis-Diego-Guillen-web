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

## 2. Variables de entorno de build y bindings runtime

Las variables `VITE_*` y `SITE_URL` (ver `.env.example`) las lee **Vite en
tiempo de build**, no el runtime del Worker. Esto significa:

- No se configuran con `wrangler secret put`.
- Deben existir en el entorno donde se ejecuta `pnpm run build:cloudflare`
  (tu máquina o el runner de GitHub Actions), **antes** de compilar.
- Un build hecho con `VITE_CMS=mdx` publica el sitio con el contenido de
  muestra de `src/data/`, aunque el Worker esté "en producción". Verifica
  siempre qué valor tenía `VITE_CMS` en el build que vas a desplegar.

Configuración de producción vigente en GitHub Actions:

```bash
VITE_CMS=wordpress
VITE_WORDPRESS_API_URL=https://cms.luisdiegoguillen.com/wp-json/wp/v2
VITE_TURNSTILE_SITEKEY=<sitekey publica de Cloudflare Turnstile>
VITE_CF_BEACON_TOKEN=<token de Cloudflare Web Analytics, opcional — BKL-14>
SITE_URL=https://www.luisdiegoguillen.com
```

`SITE_URL` alimenta `site` en `astro.config.mjs` (usado por `@astrojs/sitemap`
y las URLs absolutas de `SeoMeta`); sin ella, el build cae a
`https://luisdiegoguillen.com` por defecto.

Además hay bindings runtime del Worker:

- `SUBSCRIBERS`: namespace KV real, declarado en `wrangler.jsonc`. Lo usa
  `src/pages/api/subscribe.ts`.
- `SESSION`: namespace KV real, declarado en `wrangler.jsonc`. Lo usa el
  adaptador de Astro para sesiones.
- `TURNSTILE_SECRET`: secreto runtime. Se configura con
  `wrangler secret put TURNSTILE_SECRET` en producción y con `.dev.vars` en
  local; no va en `.env.example` ni en `wrangler.jsonc`.
- `CONTACT_RELAY_SECRET`: secreto runtime que usa `src/lib/relay-mail.ts`
  para autenticarse contra el endpoint `POST /wp-json/ldg/v1/relay-mail` de
  `cms.luisdiegoguillen.com` (mu-plugin `contact-relay.php`). Reemplaza al
  binding `send_email` de Cloudflare: Email Sending exige el plan Workers
  Paid para enviar desde un dominio propio, y este relay envía el correo con
  `wp_mail()` desde el hosting de HostGator que ya está pagado. Se configura
  igual que `TURNSTILE_SECRET` (`wrangler secret put CONTACT_RELAY_SECRET` en
  producción, `.dev.vars` en local) y debe coincidir exactamente con la
  constante `LDG_CONTACT_RELAY_SECRET` definida en el `wp-config.php` de ese
  WordPress (nunca en un archivo versionado). En local, como el secreto no
  coincide con el real, el relay siempre responde 401 y `/api/contact` cae al
  502 — no hay forma de probar el envío real de correo sin apuntar a un
  WordPress con el mismo secreto configurado.

En GitHub Actions, el workflow manual de deploy usa estas variables/secrets del
repositorio:

- Variables: `VITE_CMS`, `VITE_WORDPRESS_API_URL`, `VITE_TURNSTILE_SITEKEY`,
  `VITE_CF_BEACON_TOKEN` (opcional, ver sección 8), `SITE_URL`.
- Secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.

El secreto `TURNSTILE_SECRET` vive en Cloudflare Workers, no en GitHub Actions,
porque el workflow solo compila y publica el Worker; la validación de Turnstile
ocurre en runtime.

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

También existe `.github/workflows/deploy.yml` (`Deploy Cloudflare`), activo y
manual (`workflow_dispatch`). Ese workflow instala dependencias, ejecuta
`pnpm test`, compila con `pnpm run build:cloudflare` usando las variables de
Actions y publica con `pnpm exec wrangler deploy` usando los secrets de
Cloudflare.

### Migración a la cuenta del cliente (corte hecho el 2026-12-28)

El sitio pasa de la cuenta personal del desarrollador a la cuenta de Cloudflare
del cliente (`info@luisdiegoguillen.com`). Los nameservers se cambiaron en
GoDaddy el 2026-12-28 y la zona nueva quedó activa a las 20:28 UTC.

- Account ID nuevo: `78b56cecb9573a124166c965f1ea09d8`.
- Zone ID nuevo: `3929c95f9606e7734a02eef343e1e357`.
- Nameservers nuevos: `lauryn.ns.cloudflare.com` y `stanley.ns.cloudflare.com`.
- Nameservers anteriores (rollback): `marty.ns.cloudflare.com` y
  `zelda.ns.cloudflare.com`.
- Dirección `workers.dev` del Worker nuevo:
  `https://luis-diego-guillen.luisdiegoguillen.workers.dev`.
- `VITE_TURNSTILE_SITEKEY`: `0x4AAAAAAG_KK4Iimk1Lv6Oz`.
- `VITE_CF_BEACON_TOKEN`: `f830170759664efca51fd1c0912631f8`.
- La ruta `www.luisdiegoguillen.com/*` de la zona nueva apunta al Worker.
- El KV `SUBSCRIBERS` se copió el 2026-12-28 con las fechas originales.
- La cuenta personal del desarrollador es miembro de la cuenta del cliente con
  el rol Administrator.
- La cuenta anterior se conserva como respaldo hasta confirmar que todo está
  estable.

Estado de la cuenta anterior, verificado en GitHub:

- Repositorio: `javier25arroyo/Luis-Diego-Guillen-web` (privado).
- Rama por defecto: `main`.
- Último push visto por GitHub: `2026-08-20T05:01:28Z`.
- Último deploy manual exitoso: `2026-08-20T05:01:34Z`, run `32334033658`.
- Commit desplegado: `88027e13c933010f9f85b313dba26f68571d368b`.
- URL publicada por Wrangler:
  `https://luis-diego-guillen.javier25arojas.workers.dev`.
- Version ID de Cloudflare: `018a22c0-5206-4d86-be59-ab6d18e871e0`.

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

> **Actualización:** desde la corrección de estabilidad de `BKL-06`
> (prueba de carga: la portada pasó de ~1.5s a ~9.4s bajo 30 peticiones
> concurrentes por falta de caché real), `src/middleware.ts` ya cachea
> explícitamente en el borde usando la Cache API del propio Worker
> (`caches.default`), que funciona en `*.workers.dev` hoy mismo sin
> necesitar esta Cache Rule ni que el dominio esté en la zona de
> Cloudflare. La Cache Rule de esta sección queda como capa extra
> opcional para después del corte (`BKL-09`), no como bloqueante.

El código ya envía las cabeceras necesarias para cachear en el borde de
Cloudflare sin retener publicaciones nuevas indefinidamente (criterio de
`BKL-06`):

- `src/middleware.ts` guarda el HTML en la Cache API del Worker con
  `cache-control: public, max-age=0, s-maxage=300,
  stale-while-revalidate=3600` y una clave que incluye el build
  (`__BUILD_ID__`), así que un deploy empieza con la caché vacía. Al
  navegador (y por tanto a la zona) le manda `cache-control: no-cache`: el
  HTML siempre se revalida y nunca se sirve una copia que apunte a
  `/_astro/*` de un build ya borrado.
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
7. **Caching** → **Configuration** → **Browser Cache TTL**: `Respect Existing
   Headers`. Con el valor por defecto (4 horas) Cloudflare reescribe el
   `max-age=0` del HTML a `max-age=14400` y el navegador guarda la página
   4 horas. Tras un deploy, esa copia apunta a `/_astro/*.css` de un build
   que ya no existe y la página sale sin estilos (pasó con «Gérmenes al
   ajillo» el 28-09-2026 al entrar desde el listado). Los assets de
   `/_astro/*` no dependen de este ajuste: ya salen con
   `max-age=31536000, immutable`.

Verificación: pide dos veces seguidas una misma ruta `/wp-json/...` y
revisa la cabecera de respuesta `cf-cache-status` — debe pasar de `MISS` (o
`DYNAMIC`) a `HIT` en la segunda petición dentro de la ventana de 5 minutos.
El HTML, en cambio, debe llegar al navegador con `cache-control: no-cache`
(nunca `max-age=14400`); lo cachea la Cache API del Worker, no la zona.

### 6.1. Pre-calentamiento de caché (`.github/workflows/warmup.yml`)

Cada 5 minutos (mismo TTL que `s-maxage` de arriba), un workflow de GitHub
Actions visita las rutas de más tráfico del sitio para que su respuesta
quede en el caché de borde antes de que la pida un visitante real. Así
ningún usuario real paga nunca la latencia de origen (WordPress en
HostGator) — ni siquiera el "primer" visitante después de que expira el
caché.

> **Historia:** la primera versión de esto era un Worker de Cloudflare
> aparte (`cron-warmup/`, con su propio Cron Trigger). Se descartó: el
> trigger quedaba bien registrado en el dashboard pero Cloudflare nunca
> entregaba el evento programado (0 invocaciones reales durante horas,
> confirmado con `wrangler tail` y las métricas del dashboard) — bug de
> plataforma conocido y reportado por varios usuarios en la comunidad de
> Cloudflare, no un error de configuración. El cron de GitHub Actions es un
> mecanismo completamente distinto (ya usado en este repo para el deploy) y
> sí entrega las corridas de forma confiable.
>
> El código de `cron-warmup/` se retiró del repo, pero el Worker desplegado
> (`luis-diego-guillen-warmup`) siguió vivo en la cuenta de Cloudflare y, a
> partir del 2026-09-03, su Cron Trigger sí empezó a dispararse (~290
> invocaciones diarias según la analítica de Workers), duplicando el trabajo
> de este workflow. Se borró con `wrangler delete` el 2026-09-24. No hay
> otro Worker de pre-calentamiento: si vuelve a aparecer en el dashboard,
> es un resto y se puede eliminar.

Variable de repositorio `WARMUP_BASE_URL` (Settings → Secrets and variables
→ Actions → Variables) — hoy apunta al preview de `*.workers.dev`. **Cuando
se complete el corte de DNS (`BKL-09`)**, cambiarla a
`https://www.luisdiegoguillen.com`: el caché de Cloudflare se indexa por
host completo, así que calentar el host equivocado no calienta nada para
los visitantes reales del dominio final.

**Probar sin esperar al cron:** Actions → "Cache Warmup" → Run workflow.

## 7. Release por tag (`vX.Y.Z`)

El repo ya sigue el flujo descrito en
`docs/superpowers/specs/2026-07-19-production-release-workflow-design.md`:
un tag `vMAJOR.MINOR.PATCH` sobre un commit de `main` dispara
`.github/workflows/release.yml`.

**Importante:** `release.yml` **valida y compila** (`pnpm test` + `pnpm build`),
pero **no publica en Cloudflare**. Publicar un tag deja un build validado, no
un sitio actualizado. El deploy real se hace por una de estas dos rutas:

- Ejecutar manualmente `.github/workflows/deploy.yml` desde GitHub Actions.
- Ejecutar localmente los comandos de la sección 3 desde el commit/tag que se
  quiere publicar.

```bash
git fetch origin --tags
git checkout vX.Y.Z
pnpm install --frozen-lockfile
VITE_CMS=wordpress VITE_WORDPRESS_API_URL=https://cms.luisdiegoguillen.com/wp-json/wp/v2 VITE_TURNSTILE_SITEKEY=<sitekey> SITE_URL=https://www.luisdiegoguillen.com pnpm run deploy:cloudflare
```

### Automatización pendiente (`BKL-15`)

El repositorio ya tiene deploy manual en CI con credenciales configuradas. Lo
que sigue pendiente es **conectar el deploy al flujo de release por tag**:

1. Reutilizar las variables/secrets ya existentes en GitHub Actions.
2. Añadir un paso final a `release.yml`, después de "Compilar", que ejecute
   `pnpm run build:cloudflare` y `pnpm exec wrangler deploy` con las mismas
   variables que `deploy.yml`.
3. Probar con un tag de parche siguiendo el mismo protocolo de confirmación
   usado en `docs/superpowers/plans/2026-07-23-cicd-github-actions.md`
   (Task 3): cualquier push de tag a `origin` es una acción visible en el
   repositorio compartido y requiere confirmación explícita antes de
   ejecutarse.

No cambies `release.yml` para desplegar automáticamente hasta decidir si cada
tag debe publicar producción o si se mantiene la promoción manual con
`Deploy Cloudflare`.

## 8. Servicios runtime: Turnstile, correo, KV y analítica

Antes de validar formularios en producción, confirma estos recursos en
Cloudflare:

1. Turnstile: el sitekey público debe coincidir con `VITE_TURNSTILE_SITEKEY`
   en GitHub Actions y el secreto debe existir en el Worker:
   `wrangler secret put TURNSTILE_SECRET`. Si el widget ya existe pero se
   perdió el secreto, se puede recuperar sin entrar al dashboard con un
   `wrangler` global autenticado (scope `challenge-widgets.write`):
   `wrangler turnstile widget get --json` — así se resolvió el hallazgo de
   seguridad de `BKL-13` (ver `BACKLOG_DESPLIEGUE.md`).
2. Correo del formulario (relay a HostGator): Cloudflare Email Sending exige
   el plan Workers Paid para enviar desde un dominio propio (verificado
   2026-09-03, ver `GUIA_CORTE_PRODUCCION.md` §4.2), así que el formulario no
   usa el binding `send_email` de Cloudflare. En su lugar:
   - `wordpress-config/mu-plugins/contact-relay.php` expone
     `POST /wp-json/ldg/v1/relay-mail` en `cms.luisdiegoguillen.com` y entrega
     el correo con `wp_mail()` (servidor de HostGator).
   - El `wp-config.php` de ese WordPress debe definir
     `LDG_CONTACT_RELAY_SECRET` (nunca versionado).
   - El Worker necesita el secreto gemelo: `wrangler secret put
     CONTACT_RELAY_SECRET`.
   - El remitente es `formulario@cms.luisdiegoguillen.com` (subdominio), no
     la raíz del dominio: la raíz tiene SPF `-all` por Microsoft 365 y un
     correo "From" saliente de HostGator lo fallaría. `cms.luisdiegoguillen.com`
     necesita su propio TXT SPF en Cloudflare DNS autorizando el servidor de
     HostGator (`v=spf1 a ~all`, dado que el registro A de `cms` ya apunta a
     ese servidor).
   - **Esto solo afecta el correo saliente del formulario**; el buzón
     `info@luisdiegoguillen.com` en sí corre en Microsoft 365, no en
     HostGator ni en Cloudflare — ver "Correo del dominio" en `HOSTING.md`.
3. KV: los namespaces `SUBSCRIBERS` y `SESSION` deben existir con los IDs de
   `wrangler.jsonc`.
4. Local: `.dev.vars` debe contener `TURNSTILE_SECRET` y `CONTACT_RELAY_SECRET`
   para que los endpoints arranquen con `pnpm run preview:cloudflare`. Como el
   `CONTACT_RELAY_SECRET` local no coincide con el real, el envío de correo no
   se puede probar completo en local (el relay siempre responde 401).
5. Web Analytics (`BKL-14`): el código ya está listo en `Layout.astro` — solo
   inyecta el script de Cloudflare cuando `VITE_CF_BEACON_TOKEN` existe, sin
   cookies ni librería. Para activarlo:
   1. Cloudflare Dashboard → **Analytics & Logs** → **Web Analytics** →
      **Add a site** → `luisdiegoguillen.com` (o el dominio de
      `*.workers.dev` si querés medir el preview antes del corte).
   2. Copia el `token` que te da (viene en el snippet `data-cf-beacon`).
   3. Agrégalo como variable de repositorio `VITE_CF_BEACON_TOKEN` en GitHub
      → Settings → Secrets and variables → Actions → Variables (es público,
      no un secreto — viaja al HTML igual que `VITE_TURNSTILE_SITEKEY`).
   4. Vuelve a desplegar (`Deploy Cloudflare`). Verifica en las DevTools →
      Network que carga `static.cloudflareinsights.com/beacon.min.js`.

Smoke test mínimo:

- Enviar `/contacto` y confirmar correo entregado a `SITE.email`.
- Enviar `/suscribase` con un correo que no esté en la lista y confirmar que
  queda en KV `SUBSCRIBERS`, que llega el aviso a `SITE.email` y que llega la
  confirmación al suscriptor. Un correo ya suscrito no recibe nada.
- Repetir con token Turnstile inválido y confirmar respuesta 400.

## 9. Rollback

```bash
wrangler deployments list      # lista los últimos deploys del Worker con su ID
wrangler rollback [deployment-id]   # sin ID, revierte al deploy anterior
```

El rollback con `wrangler` es casi instantáneo porque no recompila: vuelve a
servir un artefacto ya publicado. Para un rollback "con historial" (por
ejemplo tras un hotfix), la alternativa es volver a desplegar el tag estable
anterior siguiendo la sección 7.

## 10. Checklist de smoke test post-deploy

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
- [ ] Si `VITE_CMS=wordpress`: las imágenes destacadas y campos ACF de una
      pieza publicada en WordPress se ven bien.
- [ ] Formulario de contacto: Turnstile valida, `EMAIL` entrega el correo y
      la respuesta HTTP es 200.
- [ ] Formulario de suscripción: Turnstile valida, `SUBSCRIBERS` guarda el
      correo en KV y la respuesta HTTP es 200.

## 11. Referencias rápidas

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
