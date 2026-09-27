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
- Produces (vía nativa): respuestas HTML 200 con `Cache-Control: public, max-age=0, s-maxage=300, stale-while-revalidate=86400`; el resto sin cambios.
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
- Produces: `featuredImage` devuelve la URL **original** (`media.source_url`), no `medium_large`: `/_image` genera los anchos. `ContentImage` usa `<Image>` de `astro:assets` también para URLs de `cms.luisdiegoguillen.com` con `inferSize` y `widths={[480, 800, 1200]}`. `ContentCard` acepta `loading?: 'lazy' | 'eager'` (default `'lazy'`); los listados pasan `'eager'` al índice 0.

- [ ] **Step 1 (test):** `wordpress.mappers.test.ts` — `featuredImage` con `media_details.sizes` vacío (PNG del video) devuelve `source_url`.
- [ ] **Step 2:** Implementar y verificar `curl /_image?href=<png del video>&w=480&f=webp` → 200, `immutable`.
- [ ] **Step 3:** Verificar: `/multimedia` baja de ~613 KB (PNG 319 KB) a < 350 KB; LCP de `/publicaciones` sin `loading=lazy`; tarjetas y detalle no se rompen con imagen sin tamaños. Revisar cupo de transformaciones de Cloudflare Images.
- [ ] **Step 4:** Commit.

## Prioridad 2 — carga en WordPress y terceros

### Task 5: `getSiteContent` una vez por petición, en paralelo, con timeout corto y sin cachear degradados
Hallazgos: `servidor-cache-sitecontent-secuencial-duplicado`, `servidor-cache-timeouts-cadena-sitecontent`.

**Files:** `src/cms/adapters/wordpress.ts:55-67,169-180`, `src/cms/index.ts`, páginas que llaman `getSiteContent` antes de un `Promise.all` (`src/pages/index.astro:20-25`, `src/pages/summa/index.astro:15-16`), `src/middleware.ts`.

**Interfaces:**
- Produces: memo de `getSiteContent()` por petición (clave: la petición; en Workers no compartir entre peticiones). Bucle de `SITE_PAGES`: pasa al siguiente slug solo con array vacío; ante excepción corta y devuelve `DEFAULT_SITE_CONTENT`. `AbortSignal.timeout(4_000)`. Un render con datos de respaldo marca `locals.degraded = true` y el middleware responde `Cache-Control: no-store`.

- [ ] Tests: memo llama a `fetch` una sola vez para dos `getSiteContent()`; excepción en el primer slug no prueba los otros dos; timeout de 4 s.
- [ ] Verificar con el proxy de conteo (método de la auditoría): `/` pasa de 6 llamadas / 3 oleadas a ≤ 5 / 1–2; `/autor` y `/contacto` de 2 idénticas a 1.
- [ ] Commit.

### Task 6: Fachada del reproductor de Facebook
Hallazgo: `metricas-lab-facebook-embed-eager`, `assets-frontend-06`. **File:** `src/components/MediaDetailView.astro`. Mostrar `item.image` (o placeholder) con botón «Reproducir» accesible (`<button>` con `aria-label`); al clic, reemplazar por el `<iframe>` actual. Solo para Facebook (YouTube/Spotify quedan como hoy). Verificar: ~2.3 MB menos antes del clic; el video se reproduce tras el clic (en móvil puede requerir un segundo toque, documentarlo). Commit.

### Task 7: Turnstile solo en páginas con formulario y al acercarse
Hallazgos: `metricas-lab-turnstile-global`, `assets-frontend-05`, `bundle-build-03`. **Files:** `src/layouts/Layout.astro:102-103` (quitar), `src/lib/contact-form.client.ts` (inyectar `api.js?render=explicit&onload=onTurnstileReady` una vez, solo si existe `.cf-turnstile[data-sitekey]`, con `IntersectionObserver` `rootMargin: '400px'` o primer `focusin`; tope del poll 50 intentos), `src/pages/index.astro:338` (import estático). Verificar el caso de Review Focus (dos páginas con formulario seguidas) y que el envío sigue validando. Commit.

## Prioridad 3 — ajustes menores

### Task 8: Ajustes de zona y beacons (pasos manuales del usuario + 1 cambio)
- Desactivar Speed Brain en el dashboard (`servidor-cache-speed-brain-rechazado`, `assets-frontend-09`): ClientRouter ya hace prefetch.
- Un solo beacon de Web Analytics (`metricas-lab-beacon-cf-duplicado`): quitar `Layout.astro:105-112` y `VITE_CF_BEACON_TOKEN`, o apagar la inyección automática — decide el usuario cuál dataset conserva.
- Browser Cache TTL = «Respect Existing Headers» (`servidor-cache-browser-ttl-4h`) solo si se prioriza frescura sobre velocidad de visitas repetidas.

### Task 9: Detalles
- `src/pages/articulos/index.astro:71`: `hidden={filtered.length > 0}` en el estado vacío (CLS 0.08).
- `astro.config.mjs`: probar `build: { inlineStylesheets: 'always' }` y quedarse con él solo si el FCP de primera visita mejora (`bundle-build-06`).
- `src/middleware.ts`: cachear también `xml` y los 404 con `s-maxage=120` tras resolver `legacyArticleRedirect` (`servidor-cache-solo-html-200`) — solo si no entró la vía nativa de la Task 3.
- `per_page=100` en detalles (`servidor-cache-colecciones-per-page-100`): pedir por slug en `getSingle` para podcast/multimedia/summa en vez de la colección completa.

Cada punto con su verificación y commit propio.
