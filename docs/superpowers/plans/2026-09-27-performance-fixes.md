# Performance: corrección de la auditoría del 2026-09-27 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Resolver, de mayor a menor prioridad, los hallazgos confirmados de la auditoría de performance (móvil primero).

**Architecture:** Cambios pequeños y aislados por tarea sobre el frontend Astro 7 SSR en Cloudflare Workers; la lógica pura (clave de caché, memo de `getSiteContent`, degradado, tamaños de imagen) se prueba con vitest; lo visual se verifica en el navegador con perfil móvil (Chrome headless por CDP, mismo método de la auditoría) antes/después.

**Tech Stack:** Astro 7.3, @astrojs/cloudflare 14.3.3, wrangler 4.139, vitest 4, TypeScript.

**Spec:** Resultado de la auditoría (workflow `wf_345c918f-ecc`, salida en `tasks/wr0sw9nrb.output` del scratchpad de la sesión; resumen en la conversación del 2026-09-27). Cada tarea cita el id del hallazgo.

## Global Constraints

- Nunca `git push`; commit local al final de cada tarea (CLAUDE.md). Sin trailer `Co-Authored-By`.
- No agregar dependencias nuevas.
- Reglas de `docs/concepto-sitio-web-mandamientos.md` intactas (navegación, textos legales, formulario en cada detalle).
- WordPress sigue mandando: nada puede impedir que una edición en WP se vea en ≤ 5 min + 1 visita.
- Medir antes y después en móvil (412×823, DPR 1.75, CPU 4×, 562.5 ms RTT, 1.47 Mbps) en `/`, `/autor`, `/publicaciones/la-alquimia-de-la-bestia`, `/summa/el-espiritu-de-la-ciencia`, `/multimedia/<slug del video>`.
- `pnpm test` y `pnpm check` en verde al cerrar cada tarea.

## Review Focus

- Navegación con ClientRouter (ir y volver entre páginas): los init no deben correr dos veces (menú que abre y cierra en el mismo toque, listeners duplicados).
- `prefers-reduced-motion: reduce`: el contenido debe verse igual que hoy.
- WordPress caído o lento: la página no debe tardar > ~5 s ni quedar cacheada en versión degradada.
- Formularios con Turnstile tras navegar entre dos páginas con formulario: el widget se monta una sola vez y el token se renueva.
- Imágenes de WordPress sin `media_details.sizes` (PNG pequeño, subida sin tamaños): la tarjeta y el detalle no se rompen.

---

## Prioridad 1 — lo que ve el usuario en celular

### Task 1: Hero visible desde el primer pintado e init sin esperar `window.load`
Hallazgos: `metricas-lab-reveal-espera-load`, `assets-frontend-01`, `bundle-build-02`, `missed-02`, `metricas-lab-interaccion-espera-load`, `metricas-lab-clarity-long-task`, `assets-frontend-07`.

**Files:**
- Create: `src/lib/page-ready.ts`
- Modify: `src/pages/index.astro:60-77` (Reveal del hero), `src/pages/autor.astro:31,63`, `src/pages/publicaciones/[slug].astro:161`
- Modify (reemplazar `document.addEventListener('astro:page-load', fn)` por `onPageReady(fn)`): `src/layouts/Layout.astro:241`, `src/components/Nav.astro:72`, `src/components/ConversationForm.astro:52`, `src/components/MediaListing.astro:61`, `src/components/Signature.astro:256`, `src/pages/articulos/index.astro:80`, `src/pages/contacto.astro:91`, `src/pages/index.astro:312`, `src/pages/publicaciones/index.astro:77`, `src/pages/resenas.astro:257`, `src/pages/summa/[slug].astro:95`, `src/pages/suscribase.astro:54`
- Modify: `src/layouts/Layout.astro:114-129` (Clarity)

**Interfaces:**
- Produces: `onPageReady(fn: () => void): void` en `src/lib/page-ready.ts` — ejecuta `fn` de inmediato (los `<script>` procesados de Astro son módulos diferidos: el DOM ya está parseado) y la registra en `astro:after-swap` para las navegaciones de ClientRouter. No usa `astro:page-load` (en la carga inicial Astro lo dispara con `window.load`).

- [ ] **Step 1:** Medir línea base móvil (FCP, LCP, momento del primer `.reveal.in`, `load`) en `/` y `/autor`. Esperado hoy: `.reveal.in` ≈ 5.4 s en `/`.
- [ ] **Step 2:** Crear `onPageReady` y reemplazar los 12 listeners listados. Los handlers ya toleran elementos ausentes (hoy corren en todas las páginas).
- [ ] **Step 3:** En el hero de `index.astro`, `autor.astro` y `publicaciones/[slug].astro:161`, usar `<Reveal animate={false}>` (lo que está sobre el pliegue no se oculta).
- [ ] **Step 4:** Clarity: dejar el stub `window.clarity` (cola) inmediato e inyectar el `<script src=https://www.clarity.ms/tag/...>` dentro de `addEventListener('load', …, { once: true })`.
- [ ] **Step 5:** Verificar en navegador: (a) hero visible en el FCP con opacity 1; (b) menú móvil responde antes de `load`; (c) navegar `/` → `/articulos` → atrás: menú abre/cierra con un toque; (d) reduced-motion sin cambios. `pnpm test` y `pnpm check` en verde.
- [ ] **Step 6:** Commit `Hero visible desde el primer pintado; init sin esperar window.load`.

### Task 2: Fuentes — sin eje opsz y respaldo con métricas ajustadas (desplegar junto con Task 1)
Hallazgos: `metricas-lab-font-swap-cls`, `metricas-lab-fuentes-peso-opsz`, `assets-frontend-02`, `bundle-build-04`, `missed-01`. Sin esta tarea, la Task 1 destapa un CLS de 0.24 en `/`.

**Files:**
- Modify: `src/layouts/Layout.astro:57` (`FONTS_URL`), `src/styles/main.css:19-21` (tokens de fuente) + nuevas `@font-face` de respaldo.

- [ ] **Step 1:** `FONTS_URL` = `https://fonts.googleapis.com/css2?family=Newsreader:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Instrument+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap` (solo se quita `opsz,` y `6..72,`; medido: −156 KB).
- [ ] **Step 2:** Declarar `@font-face` `'Newsreader Fallback'` (`src: local('Georgia')`) e `'Instrument Sans Fallback'` (`src: local('Arial')`) con `size-adjust`, `ascent-override`, `descent-override`, `line-gap-override` calculados de las métricas de cada woff2 (calcularlas con las tablas `hhea`/`OS/2` del archivo descargado; anotar el cálculo en un comentario). Insertarlas detrás de la fuente web en `--font-display` y `--font-body`.
- [ ] **Step 3:** Verificar: CLS móvil en `/summa/el-espiritu-de-la-ciencia` < 0.05 (hoy 0.21) y en `/` con reduced-motion < 0.05 (hoy 0.24). Capturas antes/después de `display-xl` para que el cliente apruebe la pérdida del tamaño óptico.
- [ ] **Step 4:** Decidir Cloudflare Fonts (`missed-01`): comprobar en el HTML de www si aparece `<style>` con `/cf-fonts/`; si no, desactivar Cloudflare Fonts en el dashboard para recuperar los `preconnect` (paso manual del usuario, anotarlo en el commit).
- [ ] **Step 5:** Commit `Fuentes sin eje opsz y respaldo con métricas ajustadas`.

### Task 3: Caché de borde con renovación en segundo plano real
Hallazgos: `servidor-cache-swr-no-funciona`, `servidor-cache-workers-caching-nativo`, `servidor-cache-query-tracking`, `servidor-cache-head-sin-cache`.

**Decisión:** Workers Caching nativo (docs: `developers.cloudflare.com/workers/cache/`, `"cache": { "enabled": true }`, compat date 2026-09-26, GET y HEAD comparten entrada, honra `stale-while-revalidate`, purga con `ctx.cache.purge()`). **Gate:** el `config-schema.json` de wrangler 4.139 solo lo define por entrypoint (`WorkerEntrypointExport.cache`), no en la raíz. Si `pnpm exec wrangler deploy --dry-run` rechaza la clave o el adaptador no la copia a `dist/server/wrangler.json`, actualizar wrangler; si aun así no está disponible, usar la alternativa manual.

**Files:**
- Modify: `wrangler.jsonc` (`cache.enabled`, `compatibility_date` ≥ `2026-09-26`), `src/middleware.ts` (quitar `cache.match`/`inFlight`/`cache.put` si entra la vía nativa), `src/middleware.test.ts`.

**Interfaces:**
- Produces (vía nativa): respuestas HTML 200 con `Cache-Control: public, max-age=0, s-maxage=300, stale-while-revalidate=86400`; el resto sin cambios. Límite conocido: la caché nativa se consulta antes del Worker, así que `fbclid`/`utm_*` siguen generando un MISS por clic (aceptado; no se puede normalizar la clave sin la vía manual).
- Al pasar `compatibility_date` a `2026-09-26`, correr `pnpm test` y revisar en `wrangler dev` el formulario de contacto y el proxy `/wp-json` (cambios de runtime entre fechas).
- Produces (alternativa manual): `cacheKey(url: string): string` exportada de `src/middleware.ts` — quita parámetros `^(utm_|fbclid|gclid|msclkid|mc_)`, conserva `q` y `cat`; entrada guardada con `s-maxage=86400` y cabecera `x-rendered-at`; si la edad > 300 000 ms se sirve la copia y se re-renderiza con `waitUntil` (sin duplicar gracias a `inFlight`).

- [ ] **Step 1 (test, vía manual):** `cacheKey('https://x/?fbclid=1&utm_source=a&q=b')` → `'https://x/?q=b'`; `cacheKey('https://x/articulos?cat=ensayos')` sin cambios.
- [ ] **Step 2:** Spike del gate con `wrangler deploy --dry-run` y `wrangler dev`; anotar el resultado en el commit.
- [ ] **Step 3:** Implementar la vía elegida.
- [ ] **Step 4:** Verificar en preview/producción: dos GET → HIT; tras > 300 s la primera petición sale HIT/UPDATING (no MISS de 0.5–0.95 s); HEAD → HIT con security headers.
- [ ] **Step 5:** Commit.

### Task 4: Imágenes de WordPress por `/_image` con srcset y prioridad del LCP
Hallazgos: `metricas-lab-wp-imagenes-fuera-de-image`, `assets-frontend-03`, `bundle-build-01`, `metricas-lab-wp-imagenes-sin-srcset`, `metricas-lab-png-multimedia`, `assets-frontend-04`, `metricas-lab-lcp-lazy-publicaciones`, `metricas-lab-summa-primera-imagen-lazy`, `assets-frontend-10`.

**Files:**
- Modify: `astro.config.mjs` (`image.remotePatterns: [{ protocol: 'https', hostname: 'cms.luisdiegoguillen.com', pathname: '/wp-content/uploads/**' }]`), `src/cms/adapters/wordpress.mappers.ts:235-238` (`featuredImage`), `src/components/ContentImage.astro` (rama WP), `src/components/BookCard.astro:36-45`, `src/pages/publicaciones/[slug].astro:133-141`, `src/components/ContentCard.astro` + `MediaListing.astro` + `src/pages/publicaciones/index.astro` + `src/pages/summa/index.astro:56` (prop `loading`), `src/pages/summa/[slug].astro:54` (`fetchpriority="high"`).

**Interfaces:**
- Produces: `featuredImage` devuelve la URL **original** (`media.source_url`), no `medium_large`: `/_image` genera los anchos. El tipo `image?: string` no cambia.
- Produces: `heightForRatio(ratio: string, width: number): number` en `src/lib/local-images.ts` (`'16/10'`, 1200 → 750; `'2/3'`, 800 → 1200; ratio inválido → lanza).
- `ContentImage` (rama no local): si `src` empieza con `https://cms.luisdiegoguillen.com/wp-content/uploads/`, `<Image src={src} width={1200} height={heightForRatio(ratio, 1200)} fit="cover" widths={[480, 800, 1200]} sizes={sizes} …>`; cualquier otra URL externa sigue con `<img>` plano. **No usar `inferSize`**: en SSR descargaría la imagen en cada render.
- `ContentCard` acepta `loading?: 'lazy' | 'eager'` (default `'lazy'`) y lo pasa a `ContentImage`; `MediaListing`, `src/pages/articulos/index.astro`, `src/pages/publicaciones/index.astro` (BookCard) y `src/pages/summa/index.astro:56` pasan `'eager'` al índice 0.

- [ ] **Step 1 (tests):** en `src/lib/local-images.test.ts`, `heightForRatio` con los tres casos de arriba. En `src/cms/adapters/wordpress.mappers.test.ts`, `featuredImage` (vía `mapWordPressMediaItem`) con `media_details: {}` devuelve `source_url`, y con `sizes.medium_large` también devuelve `source_url`.
- [ ] **Step 2:** Correr `pnpm vitest run src/lib/local-images.test.ts src/cms/adapters/wordpress.mappers.test.ts` → FAIL.
- [ ] **Step 3:** Implementar `heightForRatio`, `featuredImage`, `remotePatterns`, la rama de `ContentImage`, la misma rama en `BookCard.astro:36-45` y `publicaciones/[slug].astro:133-141` (ratio `2/3`, ancho 800), `loading` en `ContentCard` y `fetchpriority="high"` en `summa/[slug].astro:54`.
- [ ] **Step 4:** Tests → PASS. Con `pnpm run preview:cloudflare`: `curl -sI "/_image?href=<png del video>&w=480&h=300&f=webp"` → 200.
- [ ] **Step 5:** Verificar: `/multimedia` baja de ~613 KB (PNG 319 KB) a < 350 KB; la primera portada de `/publicaciones` sin `loading=lazy`; tarjeta y detalle se ven con una imagen sin `sizes`. Revisar el cupo de transformaciones de Cloudflare Images en el dashboard.
- [ ] **Step 6:** Commit `Imágenes de WordPress por /_image con srcset y prioridad del LCP`.

## Prioridad 2 — carga en WordPress y terceros

### Task 5: `getSiteContent` una vez por petición, en paralelo, con timeout corto y sin cachear degradados
Hallazgos: `servidor-cache-sitecontent-secuencial-duplicado`, `servidor-cache-timeouts-cadena-sitecontent`.

**Files:** `src/cms/adapters/wordpress.ts:55-67,169-180`, `src/cms/index.ts`, páginas que llaman `getSiteContent` antes de un `Promise.all` (`src/pages/index.astro:20-25`, `src/pages/summa/index.astro:15-16`), `src/middleware.ts`.

**Interfaces:**
- Create: `src/cms/request-scope.ts` con `AsyncLocalStorage` de `node:async_hooks` (disponible por `nodejs_compat`):
  - `runInRequestScope<T>(fn: () => Promise<T>): Promise<T>` — abre un almacén nuevo por petición.
  - `memoInRequest<T>(key: string, fn: () => Promise<T>): Promise<T>` — dentro de un scope devuelve la misma promesa para la misma clave; fuera de un scope llama a `fn` sin memo.
  - `markDegraded(): void` y `isDegraded(): boolean` — bandera del scope actual.
  - **No** compartir promesas entre peticiones: en Workers, esperar I/O iniciado por otra petición puede fallar.
- `WordPressAdapter.getSiteContent()` pasa por `memoInRequest('siteContent', …)`. Bucle de `SITE_PAGES`: pasa al siguiente slug solo con array vacío; ante excepción llama a `markDegraded()`, corta y devuelve `DEFAULT_SITE_CONTENT`. `request()` usa `AbortSignal.timeout(4_000)`. Las colecciones que caen al respaldo (`strict` en `src/cms/index.ts`) también llaman a `markDegraded()`.
- `src/middleware.ts` envuelve `next()` en `runInRequestScope`; si `isDegraded()`, responde con `Cache-Control: no-store` y no guarda en caché.
- `src/pages/index.astro:20-25` y `src/pages/summa/index.astro:15-16`: `getSiteContent()` entra en el mismo `Promise.all` que el resto.

- [ ] **Step 1 (tests, `src/cms/request-scope.test.ts`):** dos `memoInRequest('k', fn)` en un scope → `fn` una vez; dos scopes → dos veces; fuera de scope → `fn` cada vez; `markDegraded()` en un scope no afecta a otro.
- [ ] **Step 2 (tests, `wordpress.ts`):** con `fetch` simulado que lanza en el primer slug, `getSiteContent()` hace 1 llamada (no 3), devuelve `DEFAULT_SITE_CONTENT` y deja `isDegraded() === true`.
- [ ] **Step 3:** Correr los tests → FAIL. Implementar. Tests → PASS.
- [ ] **Step 4:** Verificar con el proxy de conteo (método de la auditoría): `/` pasa de 6 llamadas en 3 tandas a 5 en 1; `/autor` y `/contacto` de 2 idénticas a 1; con WordPress apagado (URL inválida en `.env` local) la página responde en < 5 s con `Cache-Control: no-store`.
- [ ] **Step 5:** Commit `getSiteContent una vez por petición, timeout de 4 s y sin cachear renders degradados`.

### Task 6: Fachada del reproductor de Facebook
Hallazgos: `metricas-lab-facebook-embed-eager`, `assets-frontend-06` (~2.3 MB y 1.3 s de `load` antes de cualquier clic).

**Files:**
- Modify: `src/lib/player.ts`, `src/lib/player.test.ts`, `src/components/MediaDetailView.astro:83-105`

**Interfaces:**
- Consumes: `extractPlayer(html)` → `{ player?: Player; body?: string }`.
- Produces: `Player` suma `facade: boolean` (`true` solo si `src` empieza con `https://www.facebook.com/plugins/video.php`). YouTube y Spotify quedan como hoy.
- En `MediaDetailView`, con `player.facade`: `<button type="button" data-player-facade data-src={player.src} aria-label={`Reproducir: ${item.title}`}>` que contiene la imagen destacada (o el `PH` actual) y un ícono de play centrado. Un único listener delegado en `document` (`click` → `closest('[data-player-facade]')`), registrado una vez en el módulo, reemplaza el botón por el mismo `<iframe>` de hoy con `&autoplay=true` en `src`.

- [ ] **Step 1 (test):** en `player.test.ts`, el caso de Facebook devuelve `facade: true`; el de YouTube y el de Spotify, `facade: false`.
- [ ] **Step 2:** `pnpm vitest run src/lib/player.test.ts` → FAIL.
- [ ] **Step 3:** Implementar `facade` y el botón con su listener.
- [ ] **Step 4:** Tests → PASS. Verificar en el navegador: antes del clic no hay peticiones a `facebook.com`; tras el clic el video carga (en móvil puede pedir un segundo toque: anotarlo); el botón se activa con teclado (Enter/Espacio) y tiene foco visible.
- [ ] **Step 5:** Commit `Fachada del reproductor de Facebook: el iframe carga al hacer clic`.

### Task 7: Turnstile solo en páginas con formulario y al acercarse
Hallazgos: `metricas-lab-turnstile-global`, `assets-frontend-05`, `bundle-build-03`.

**Files:**
- Modify: `src/layouts/Layout.astro:92-103` (quitar el stub, el `<script src=…api.js>` y el comentario), `src/lib/contact-form.client.ts:12-60`, `src/pages/index.astro:338` (import dinámico → estático al inicio del `<script>`)

**Interfaces:**
- Produces: `loadTurnstile(): Promise<void>` interna en `contact-form.client.ts` — inyecta una sola vez en `<head>` (que ClientRouter conserva) `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileReady`, define `window.onTurnstileReady` antes de inyectar, y resuelve cuando existe `window.turnstile`. Llamadas repetidas devuelven la misma promesa.
- `renderTurnstileWidgetsWhenReady()` pasa a: sin `.cf-turnstile[data-sitekey]` → no hace nada; con widgets → `IntersectionObserver` (`rootMargin: '400px'`) sobre cada contenedor y `focusin` en su `form`; al primero de los dos, `await loadTurnstile()` y `render` de ese widget (el `WeakMap` evita el doble montaje). Se elimina el poll sin límite.
- La CSP no cambia (el origen ya está en `script-src` y `frame-src`).

- [ ] **Step 1:** Implementar.
- [ ] **Step 2:** Verificar en el navegador: `/articulos` y `/summa` no piden `challenges.cloudflare.com`; en `/contacto` el widget aparece al hacer scroll hasta el formulario; enviar el formulario de prueba sigue validando (sin token → error «No pudimos verificar…»); navegar `/contacto` → detalle de publicación con ClientRouter: cada widget se monta una sola vez (caso de Review Focus).
- [ ] **Step 3:** `pnpm test` y `pnpm check` en verde. Commit `Turnstile solo en páginas con formulario y al acercarse`.

## Prioridad 3 — ajustes menores

### Task 8: Ajustes de zona y beacons
Hallazgos: `servidor-cache-speed-brain-rechazado`, `assets-frontend-09`, `metricas-lab-beacon-cf-duplicado`, `servidor-cache-browser-ttl-4h`.

- [ ] **Step 1 (usuario, dashboard):** Speed → Optimization → desactivar Speed Brain. ClientRouter ya hace prefetch por hover, y Speed Brain responde 503 a todo prefetch en un Worker. Verificar: el HTML ya no trae la cabecera `Speculation-Rules`.
- [ ] **Step 2 (decisión del usuario):** conservar un solo dataset de Web Analytics. Si se conserva el de la zona (token `bd4730fd…`), quitar `Layout.astro:105-112`, `VITE_CF_BEACON_TOKEN` de `.env.example` y la mención en `DEPLOY_CLOUDFLARE.md` §8. Si se conserva el manual (`fe217c4f…`), apagar la inyección automática en Web Analytics → sitio → «Automatic setup». Verificar: una sola descarga de `beacon.min.js` y un solo POST a `/cdn-cgi/rum`.
- [ ] **Step 3 (usuario, opcional):** Browser Cache TTL = «Respect Existing Headers» solo si se prefiere frescura estricta a navegaciones repetidas más rápidas. Con Workers Caching (Task 3) la configuración de zona no afecta al HTML del Worker.
- [ ] **Step 4:** Commit del cambio de código del Step 2, si lo hubo.

### Task 9: Detalles
Cada punto con su verificación y commit propio.

- [ ] **9a — estado vacío de `/articulos`** (`metricas-lab-cls-articulos-estado-vacio`): en `src/pages/articulos/index.astro:71`, `hidden={filtered.length > 0}`. Verificar: con 0 artículos, CLS móvil de `/articulos` < 0.01 (hoy 0.08); con filtro `?q=` sin resultados, el mensaje sigue apareciendo.
- [ ] **9b — CSS inline** (`bundle-build-06`): `build: { inlineStylesheets: 'always' }` en `astro.config.mjs`. Medir el FCP de primera visita en `/` antes y después, 3 corridas cada uno. Quedarse con el cambio solo si la mediana mejora ≥ 100 ms; si no, revertir y anotarlo en este plan.
- [ ] **9c — XML y 404 en caché** (`servidor-cache-solo-html-200`): solo si la Task 3 terminó con la alternativa manual. En `src/middleware.ts`, cachear también `content-type` que contenga `xml`, y los 404 (después de `legacyArticleRedirect`) con `s-maxage=120`. Test en `middleware.test.ts`: un 404 sale con `s-maxage=120`. Con la vía nativa basta con poner ese `Cache-Control` en la respuesta 404.
- [ ] **9d — tope de 100 ítems** (`servidor-cache-colecciones-per-page-100`): las páginas de detalle necesitan la colección entera (anterior/siguiente y relacionados), así que no se cambia a buscar por slug. En `getCollection` (`src/cms/adapters/wordpress.ts:130-145`), leer `X-WP-TotalPages` de la primera respuesta y pedir las páginas restantes en paralelo. Test con `fetch` simulado: 2 páginas de 100 → 200 ítems en orden; sin la cabecera → solo la primera página.

## Fuera de alcance (decidido)

- **Prerenderizar páginas** (`servidor-cache-prerender-vs-purga`): todas dependen de WordPress en el layout y el deploy es manual. La vía es la caché de la Task 3; una purga al publicar (`ctx.cache.purge()` con tags desde un hook de WordPress) queda para un plan aparte.
- **Quitar ClientRouter** (`bundle-build-05`, 16.4 KB): se conserva por las transiciones y el prefetch. Con la Task 1 deja de bloquear la inicialización, que era su costo real.
