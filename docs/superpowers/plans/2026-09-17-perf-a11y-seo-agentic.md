# Performance, Accessibility, SEO y Agentic Browsing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cerrar los huecos reales (no los ya resueltos) en accessibility, security headers/best practices, SEO estructurada y agentic browsing, y convertir el buen estado actual de performance/a11y/SEO en un gate de CI que impida regresiones futuras.

**Architecture:** Cambios puntuales y de bajo riesgo sobre archivos existentes: `src/middleware.ts` (Content-Security-Policy junto a las cabeceras de seguridad ya presentes), `src/layouts/Layout.astro` (skip-link), `src/components/ConversationForm.astro` (regiones `aria-live`), `src/lib/schema.ts` + `src/pages/resenas.astro` (nuevo `reviewSchema`), las tres páginas de detalle con `<article>` semántico, un `public/llms.txt` nuevo, y `.github/workflows/pr-validation.yml` (dos gates nuevos: typecheck+contraste, y Lighthouse CI).

**Tech Stack:** Astro 7 SSR (`@astrojs/cloudflare`), TypeScript strict, Vitest, Tailwind v4, GitHub Actions.

**Spec:** Ninguno previo — este plan nace de una auditoría directa del código (ver «Diagnóstico» abajo), no de un spec de brainstorming. Referencia normativa del sitio: [docs/concepto-sitio-web-mandamientos.md](../../concepto-sitio-web-mandamientos.md).

## Global Constraints

- No reordenar la navegación ni alterar el texto legal del pie de página (mandamientos §1, §2) — ninguna tarea de este plan lo requiere, pero ningún cambio debe tocarlos.
- No romper el cache-control / cache de borde ya implementado en `src/middleware.ts` (`s-maxage=300`, colapso de renders concurrentes).
- La licencia real del contenido es **CC BY-NC-ND 4.0** — cualquier texto nuevo (`llms.txt`) debe citarla tal cual, sin inventar otra.
- El nombre público primario sigue siendo "Luis Diego Guillén" (mandamientos §0) — no cambia en ningún metadato nuevo.
- Gestor de paquetes: `pnpm` (`packageManager: pnpm@11.17.0`, pinned). No usar `npm`/`yarn` en ningún comando de este plan.
- `VITE_CMS=mdx` es el modo por defecto sin credenciales de WordPress — todos los comandos de verificación de este plan deben poder correr así, sin depender de `cms.luisdiegoguillen.com` en vivo.

---

## Diagnóstico (no repetir este trabajo)

Auditoría del código actual (2026-09-17) antes de planificar, para no re-implementar lo que ya existe:

**Ya resuelto — no tocar:**
- Canonical, Open Graph, Twitter Cards, `noindex` condicional: `src/components/SeoMeta.astro`.
- JSON-LD `WebSite`/`Person` con `@id` enlazados, `sameAs`/`award`/`knowsAbout`/`worksFor` verificados a mano: `src/lib/schema.ts`, `src/data/constants.ts`, `src/layouts/Layout.astro`.
- JSON-LD `Article`, `Book`, `BreadcrumbList` ya generados y usados en las páginas de detalle (`articulos/[slug]`, `summa/[slug]`, `publicaciones/[slug]`, `Breadcrumb.astro`).
- Sitemap dual (`@astrojs/sitemap` + `src/pages/sitemap-content.xml.ts` para rutas SSR dinámicas) y `robots.txt.ts` que permite todos los user-agents (incluidos los de IA: no hay bloqueo a GPTBot/ClaudeBot/PerplexityBot/etc.).
- Cache de borde en `src/middleware.ts` vía Cache API de Cloudflare, con colapso de renders concurrentes (cache stampede) y cabeceras `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` ya presentes.
- Imágenes: `loading="lazy"`, `decoding="async"`, `width`/`height`, `srcset`/`sizes` explícitos en `BookCard.astro` y consistentes en el resto de componentes; WebP pre-optimizado a mano (11–128 KB) en `public/images/`.
- Fuentes: `preconnect` + `preload` + `display=swap` en `Layout.astro:87-90`.
- `:focus-visible` global implementado en `src/styles/main.css` (sin `outline:none` sin compensar).
- `Nav.astro`: `aria-label`, `aria-expanded`, `aria-controls`, `inert` en panel móvil — ya correcto.
- `TopBar.astro`: toggle de tema con `aria-label` dinámico + región de anuncio `role="status" aria-live="polite"`.
- `resenas.astro` ya agrupa reseñas en `<article class="press-group">` — semántica correcta ahí.
- `tsconfig.json` ya extiende `astro/tsconfigs/strict` + `strictNullChecks`.
- `<time datetime>` ya presente en las páginas de artículo/Summa.

**Considerado y descartado (no entra en este plan):**
- Self-hosting/subsetting de Google Fonts: el `preconnect`+`preload`+`swap` actual ya cubre la mayor paría del costo; el ahorro adicional no justifica la complejidad de build.
- Generar variantes AVIF: los WebP actuales ya son pequeños (11–128 KB); ganancia marginal.
- Icono maskable 512×512 para el manifest: el sitio no tiene caso de uso de instalación como PWA; añadir el asset es puro costo sin beneficio real hoy.
- `set:html={article.body}`/`{entry.body}` renderiza HTML crudo del CMS sin sanitizar: es un riesgo real (XSS almacenado si la cuenta de WordPress se compromete), pero es un problema de *sanitización de contenido*, no de performance/a11y/SEO/agentic browsing — **fuera de alcance de este plan, queda anotado para uno aparte.**

---

### Task 1: Gates de CI ya existentes (typecheck + contraste) en `pr-validation.yml`

**Files:**
- Modify: `.github/workflows/pr-validation.yml`

**Interfaces:**
- Consumes: `pnpm check` (ya definido en `package.json`, ejecuta `astro check`) y `node scripts/contrast-audit.mjs` (ya existe, `process.exit(1)` si falla — ver líneas 87-143 del script).
- Produces: el job `validate` falla si hay errores de tipos o de contraste WCAG AA, antes del build.

- [ ] **Step 1: Confirmar que ambos comandos pasan hoy en local (línea base)**

Run: `pnpm check`
Expected: `0 errors`.

Run: `node scripts/contrast-audit.mjs`
Expected: última línea `Resumen: N/N pasan.` y código de salida 0 (`echo $?` → `0`).

Si alguno falla, ese es un bug preexistente a corregir *antes* de gatear CI con él — no forma parte de este plan, repórtalo aparte.

- [ ] **Step 2: Añadir los pasos al workflow**

En `.github/workflows/pr-validation.yml`, insertar dos pasos entre "Instalar dependencias" y "Ejecutar pruebas":

```yaml
      - name: Instalar dependencias
        run: pnpm install --frozen-lockfile

      - name: Verificar tipos
        run: pnpm check

      - name: Auditar contraste WCAG AA
        run: node scripts/contrast-audit.mjs

      - name: Ejecutar pruebas
        run: pnpm test
```

- [ ] **Step 3: Validar el YAML**

Run: `pnpm dlx yaml-lint .github/workflows/pr-validation.yml 2>/dev/null || node -e "require('yaml').parse(require('fs').readFileSync('.github/workflows/pr-validation.yml','utf8'))"`
Expected: sin error de parseo. (Si no hay parser de YAML a mano, basta con revisar visualmente la indentación de 6 espacios de cada `- name:` bajo `steps:`, igual que los pasos existentes.)

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/pr-validation.yml
git commit -m "ci: gate PRs on astro check y auditoría de contraste WCAG AA"
```

---

### Task 2: Skip-link al contenido principal

**Files:**
- Modify: `src/layouts/Layout.astro`

**Interfaces:**
- Consumes: clases Tailwind ya usadas en el proyecto (`sr-only`, `btn btn-primary` de `src/styles/main.css:219-221`).
- Produces: primer elemento focoable del `<body>`, salta a `id="main-content"`.

- [ ] **Step 1: Confirmar que `pnpm build` pasa antes del cambio (línea base)**

Run: `pnpm build`
Expected: build exitoso, sin errores.

- [ ] **Step 2: Añadir el skip-link y el `id` del `<main>`**

En `src/layouts/Layout.astro`, reemplazar (línea 222-227):

```astro
  <body>
    <TopBar site={site} transition:persist="topbar" />
    <Nav site={site} pathname={Astro.url.pathname} />
    <main>
      <slot />
    </main>
```

por:

```astro
  <body>
    <a
      href="#main-content"
      class="btn btn-primary sr-only focus:not-sr-only fixed top-2 left-2 z-50"
    >
      Saltar al contenido principal
    </a>
    <TopBar site={site} transition:persist="topbar" />
    <Nav site={site} pathname={Astro.url.pathname} />
    <main id="main-content">
      <slot />
    </main>
```

- [ ] **Step 3: Build**

Run: `pnpm build`
Expected: build exitoso, sin errores.

- [ ] **Step 4: Verificación manual de teclado**

Run: `pnpm dev`, abrir `http://localhost:4321/` en el navegador.
Presionar `Tab` una vez desde la barra de direcciones (sin hacer clic en la página).
Expected: aparece visible el botón "Saltar al contenido principal" en la esquina superior izquierda.
Presionar `Enter`.
Expected: el foco pasa al `<main>` (el siguiente `Tab` mueve el foco al primer elemento dentro de `<main>`, no repite TopBar/Nav).

- [ ] **Step 5: Commit**

```bash
git add src/layouts/Layout.astro
git commit -m "fix(a11y): añade skip-link al contenido principal (WCAG 2.4.1)"
```

---

### Task 3: Regiones `aria-live` en el formulario de contacto

**Files:**
- Modify: `src/components/ConversationForm.astro`

**Interfaces:**
- Consumes: `src/lib/contact-form.client.ts` (sin cambios — ya alterna `.hidden` en `[data-success]`/`[data-error]`, líneas 81-120).
- Produces: los mensajes de éxito/error de envío se anuncian a lectores de pantalla en el momento en que aparecen.

- [ ] **Step 1: Añadir `role`/`aria-live` a los contenedores de estado**

En `src/components/ConversationForm.astro`, reemplazar (línea 21-24):

```astro
  <div class="font-mono text-sm text-accent py-4" data-success hidden>
    ✓ Recibido. Gracias por escribir — recibirá una confirmación por correo.
  </div>
  <div class="font-mono text-sm text-danger py-2" data-error hidden></div>
```

por:

```astro
  <div class="font-mono text-sm text-accent py-4" data-success hidden role="status" aria-live="polite">
    ✓ Recibido. Gracias por escribir — recibirá una confirmación por correo.
  </div>
  <div class="font-mono text-sm text-danger py-2" data-error hidden role="alert" aria-live="assertive"></div>
```

- [ ] **Step 2: Build**

Run: `pnpm build`
Expected: build exitoso.

- [ ] **Step 3: Verificación manual**

Run: `pnpm dev`, ir a cualquier página con formulario de contacto (p. ej. `/contacto`).
Enviar el formulario sin llenar un campo requerido o con el checkbox de privacidad sin marcar.
Expected: el navegador muestra la validación nativa, o si el JS del formulario llega a mostrar `[data-error]`, el elemento ya no tiene el atributo `hidden` y tiene `role="alert"` (verificar con las DevTools → pestaña Elements).

- [ ] **Step 4: Commit**

```bash
git add src/components/ConversationForm.astro
git commit -m "fix(a11y): anuncia el resultado del formulario de contacto a lectores de pantalla"
```

---

### Task 4: Content-Security-Policy en `src/middleware.ts`

**Files:**
- Modify: `src/middleware.ts`

**Interfaces:**
- Consumes: ninguna nueva — reutiliza el arreglo `SECURITY_HEADERS` ya existente (líneas 17-22) y el mismo bucle que ya las aplica (líneas 84-86).
- Produces: cabecera `Content-Security-Policy` en toda respuesta HTML 200, igual que las cabeceras de seguridad ya presentes.

Orígenes de terceros confirmados en el código (no hay que adivinarlos): Google Fonts (`Layout.astro:57,87-88`), Cloudflare Turnstile (`Layout.astro:102`), Cloudflare Web Analytics beacon (`Layout.astro:104-111`), Microsoft Clarity (`Layout.astro:113-128`), WordPress (`cms.luisdiegoguillen.com`, `.env.example:16`). No hay `<iframe>`/`<audio>`/`<video>` de terceros todavía (multimedia/podcasts usan placeholders, ver memoria de "Content delivery scope") — cuando se conecten embeds reales (Spotify/YouTube) habrá que añadir sus orígenes a `frame-src`/`media-src`.

`img-src` se deja permisivo (`https:`) en vez de listar solo `cms.luisdiegoguillen.com`, porque no está confirmado si WordPress sirve medios desde un CDN distinto (Jetpack, etc.) y bloquear imágenes por error es un regreso visible sin beneficio de seguridad real.

Esta CSP usa `'unsafe-inline'` en `script-src` porque el sitio tiene varios `<script is:inline>` (tema, stub de Turnstile, Clarity) sin nonce — es la opción segura de implementar sin tocar cada script; sigue bloqueando `object-src`, `base-uri` y `frame-ancestors`, que es donde está la mayoría del valor real de una CSP para este sitio. Migrar a nonce por request (usando `locals`) es la mejora natural si el audit `csp-xss` de Lighthouse se vuelve un requisito estricto — ponytail: CSP con `'unsafe-inline'`, subir a nonce por request si hace falta pasar ese audit específico.

- [ ] **Step 1: Añadir la cabecera al arreglo existente**

En `src/middleware.ts`, reemplazar (línea 17-22):

```typescript
const SECURITY_HEADERS: [string, string][] = [
  ['X-Content-Type-Options', 'nosniff'],
  ['X-Frame-Options', 'SAMEORIGIN'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=()'],
]
```

por:

```typescript
const CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com https://www.clarity.ms",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: https:",
  "connect-src 'self' https://cms.luisdiegoguillen.com https://www.clarity.ms https://c.clarity.ms https://static.cloudflareinsights.com",
  "frame-src https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
].join('; ')

const SECURITY_HEADERS: [string, string][] = [
  ['X-Content-Type-Options', 'nosniff'],
  ['X-Frame-Options', 'SAMEORIGIN'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=()'],
  ['Content-Security-Policy', CSP_DIRECTIVES],
]
```

- [ ] **Step 2: Build**

Run: `pnpm build`
Expected: build exitoso.

- [ ] **Step 3: Verificación manual — el sitio sigue funcionando con la CSP activa**

Run: `pnpm dev`, abrir `http://localhost:4321/` con la consola de DevTools abierta (pestaña Console + Network).
Navegar Inicio → Autor → un artículo → `/contacto` (para cargar el widget de Turnstile) → alternar el tema (para activar el script inline del tema).
Expected: cero errores `Refused to ... because it violates the following Content Security Policy directive` en consola. Las fuentes cargan, el widget de Turnstile renderiza, el toggle de tema sigue funcionando.

Si aparece algún error de CSP, el origen bloqueado va a `CSP_DIRECTIVES` en la directiva correspondiente antes de continuar — no bajar a `'unsafe-inline'` en `img-src`/`connect-src` como atajo.

- [ ] **Step 4: Commit**

```bash
git add src/middleware.ts
git commit -m "feat(security): añade Content-Security-Policy a las respuestas HTML"
```

---

### Task 5: `Review` schema para las reseñas de prensa

**Files:**
- Modify: `src/lib/schema.ts`
- Modify: `src/lib/schema.test.ts`
- Modify: `src/pages/resenas.astro`

**Interfaces:**
- Produces: `reviewSchema(ctx, opts)` en `src/lib/schema.ts`, exportada junto a las demás funciones de schema.
- Consumes en `resenas.astro`: `groups` (ya calculado, línea 26-40 del archivo) y el tipo `Review` de `src/cms/types.ts` (`excerpt?`, `source`, `by?`, `date`).

- [ ] **Step 1: Write the failing test**

Añadir al final de `src/lib/schema.test.ts`:

```typescript
import { reviewSchema } from './schema'

describe('reviewSchema', () => {
  it('vincula la reseña al Book reseñado y a quien la escribió', () => {
    const result = reviewSchema(
      { origin: 'https://test.com' },
      {
        bookTitle: 'La alquimia de la Bestia',
        bookPath: '/publicaciones/la-alquimia-de-la-bestia',
        reviewBody: 'Un relato insólito.',
        publication: 'La Nación',
        reviewerName: 'Rafael Ángel Herra',
        datePublished: '2016-05-01',
      },
    )
    expect(result['@type']).toBe('Review')
    expect(result.itemReviewed).toEqual({
      '@type': 'Book',
      name: 'La alquimia de la Bestia',
      url: 'https://test.com/publicaciones/la-alquimia-de-la-bestia',
    })
    expect(result.author).toEqual({ '@type': 'Person', name: 'Rafael Ángel Herra' })
    expect(result.publisher).toEqual({ '@type': 'Organization', name: 'La Nación' })
    expect(result.reviewBody).toBe('Un relato insólito.')
    expect(result.datePublished).toBe('2016-05-01')
  })

  it('usa la publicación como autor cuando no hay nombre de quien la escribió', () => {
    const result = reviewSchema(
      { origin: 'https://test.com' },
      {
        bookTitle: 'El néctar de las tinieblas',
        bookPath: '/publicaciones/el-nectar-de-las-tinieblas',
        reviewBody: 'Una prosa exigente.',
        publication: 'Áncora',
      },
    )
    expect(result.author).toEqual({ '@type': 'Organization', name: 'Áncora' })
    expect(result.datePublished).toBeUndefined()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run src/lib/schema.test.ts`
Expected: FAIL — `reviewSchema` no existe.

- [ ] **Step 3: Implementar `reviewSchema`**

Añadir al final de `src/lib/schema.ts`:

```typescript
export function reviewSchema(
  ctx: SchemaContext,
  opts: {
    bookTitle: string
    bookPath: string
    reviewBody: string
    publication: string
    reviewerName?: string
    datePublished?: string
  },
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Review',
    itemReviewed: { '@type': 'Book', name: opts.bookTitle, url: `${ctx.origin}${opts.bookPath}` },
    reviewBody: opts.reviewBody,
    author: opts.reviewerName
      ? { '@type': 'Person', name: opts.reviewerName }
      : { '@type': 'Organization', name: opts.publication },
    publisher: { '@type': 'Organization', name: opts.publication },
    ...(opts.datePublished ? { datePublished: opts.datePublished } : {}),
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run src/lib/schema.test.ts`
Expected: PASS, 3 tests (el original de `personSchema` + los 2 nuevos).

- [ ] **Step 5: Emitir el schema por cada reseña con cita real en `resenas.astro`**

En `src/pages/resenas.astro`, cambiar el import de la línea 3:

```astro
import { repository } from '../cms'
```

por:

```astro
import { repository } from '../cms'
import { reviewSchema, toJsonLd } from '../lib/schema'
```

Después del bloque `for (const r of reviews) { ... }` (justo antes del cierre `---` del frontmatter), añadir:

```typescript
const origin = Astro.site ? Astro.site.origin : Astro.url.origin
const ISO_DATE = /^\d{4}-\d{2}-\d{2}/
const reviewSchemas = groups.flatMap((g) =>
  g.reviews
    .filter((r): r is Review & { excerpt: string } => Boolean(r.excerpt))
    .map((r) =>
      reviewSchema(
        { origin },
        {
          bookTitle: g.title,
          bookPath: `/publicaciones/${g.slug}`,
          reviewBody: r.excerpt,
          publication: r.source,
          reviewerName: r.by,
          datePublished: ISO_DATE.test(r.date) ? r.date : undefined,
        },
      ),
    ),
)
```

Y en el template, dentro de `<Layout ...>` (justo antes de `<Section class="pt-14 pb-6">`, línea 52), añadir:

```astro
  {reviewSchemas.length > 0 && <script is:inline type="application/ld+json" set:html={toJsonLd(reviewSchemas)} />}
```

- [ ] **Step 6: Build**

Run: `pnpm build`
Expected: build exitoso.

- [ ] **Step 7: Verificación manual del JSON-LD**

Run: `pnpm dev`, abrir `http://localhost:4321/resenas`, DevTools → Elements, buscar `<script type="application/ld+json">` (el último, después del de `Breadcrumb`).
Expected: un array de objetos `"@type":"Review"`, cada uno con `itemReviewed.name` igual al título de una obra real y `reviewBody` igual al texto de una cita mostrada en pantalla.
Pegar el JSON en https://validator.schema.org/ (verificación manual, no automatizable sin credenciales) y confirmar 0 errores.

- [ ] **Step 8: Commit**

```bash
git add src/lib/schema.ts src/lib/schema.test.ts src/pages/resenas.astro
git commit -m "feat(seo): añade Review schema.org a las reseñas con cita verificable"
```

---

### Task 6: `<article>` semántico en las páginas de detalle

**Files:**
- Modify: `src/pages/articulos/[slug].astro`
- Modify: `src/pages/summa/[slug].astro`
- Modify: `src/pages/publicaciones/[slug].astro`

**Interfaces:** ninguna — solo envuelve marcado existente, sin cambiar props ni lógica.

Un lector (humano, crawler o agente) no tiene hoy ninguna señal de dónde empieza y termina el contenido real de la página frente al resto de la plantilla (migas de pan, formulario de contacto, "anterior/siguiente", relacionados). `<article>` es el elemento semántico correcto para "una pieza de contenido independiente y distribuible" — exactamente lo que agentic browsing y los rich results de Google necesitan para extraer el contenido principal sin adivinar.

- [ ] **Step 1: Envolver el bloque de contenido en `src/pages/articulos/[slug].astro`**

Reemplazar (línea 58-83):

```astro
      <Section class="pb-10 max-w-4xl">
        <Eyebrow class="mb-5">{article.category}</Eyebrow>
        <h1 class="display-l mb-6">{article.title}</h1>
        <div class="flex items-center gap-5 flex-wrap font-mono text-muted" style="font-size:12px">
          <time datetime={article.date}>{article.date}</time>
          <span class="flex items-center gap-1.5">
            <Icon name="clock" size={13} /> {article.readTime} de lectura
          </span>
          <span class="flex items-center gap-1.5">
            <Icon name="eye" size={13} /> {article.reads.toLocaleString('es')} lecturas
          </span>
        </div>
      </Section>
      <Section class="pb-12 max-w-4xl">
        <PH label="imagen principal" ratio="21/9" />
      </Section>
      <Section class="pb-12">
        <div class="prose mx-auto">
          {article.body ? <div set:html={article.body} /> : <p>{article.excerpt}</p>}
          <div class="flex flex-wrap gap-2 mt-8 not-prose">
            {article.tags.map((t) => (
              <span class="chip">#{t}</span>
            ))}
          </div>
        </div>
      </Section>
```

por:

```astro
      <article>
        <Section class="pb-10 max-w-4xl">
          <Eyebrow class="mb-5">{article.category}</Eyebrow>
          <h1 class="display-l mb-6">{article.title}</h1>
          <div class="flex items-center gap-5 flex-wrap font-mono text-muted" style="font-size:12px">
            <time datetime={article.date}>{article.date}</time>
            <span class="flex items-center gap-1.5">
              <Icon name="clock" size={13} /> {article.readTime} de lectura
            </span>
            <span class="flex items-center gap-1.5">
              <Icon name="eye" size={13} /> {article.reads.toLocaleString('es')} lecturas
            </span>
          </div>
        </Section>
        <Section class="pb-12 max-w-4xl">
          <PH label="imagen principal" ratio="21/9" />
        </Section>
        <Section class="pb-12">
          <div class="prose mx-auto">
            {article.body ? <div set:html={article.body} /> : <p>{article.excerpt}</p>}
            <div class="flex flex-wrap gap-2 mt-8 not-prose">
              {article.tags.map((t) => (
                <span class="chip">#{t}</span>
              ))}
            </div>
          </div>
        </Section>
      </article>
```

- [ ] **Step 2: El mismo cambio, exacto por la misma estructura, en `src/pages/summa/[slug].astro`**

Reemplazar (línea 58-83, misma forma que el Task anterior pero con `entry` en vez de `article`):

```astro
      <Section class="pb-10 max-w-4xl">
        <Eyebrow class="mb-5">{entry.category}</Eyebrow>
        <h1 class="display-l mb-6">{entry.title}</h1>
        <div class="flex items-center gap-5 flex-wrap font-mono text-muted" style="font-size:12px">
          <time datetime={entry.date}>{entry.date}</time>
          <span class="flex items-center gap-1.5">
            <Icon name="clock" size={13} /> {entry.readTime} de lectura
          </span>
          <span class="flex items-center gap-1.5">
            <Icon name="eye" size={13} /> {entry.reads.toLocaleString('es')} lecturas
          </span>
        </div>
      </Section>
      <Section class="pb-12 max-w-4xl">
        <PH label="imagen principal" ratio="21/9" />
      </Section>
      <Section class="pb-12">
        <div class="prose mx-auto">
          {entry.body ? <div set:html={entry.body} /> : <p>{entry.excerpt}</p>}
          <div class="flex flex-wrap gap-2 mt-8 not-prose">
            {entry.tags.map((t) => (
              <span class="chip">#{t}</span>
            ))}
          </div>
        </div>
      </Section>
```

por:

```astro
      <article>
        <Section class="pb-10 max-w-4xl">
          <Eyebrow class="mb-5">{entry.category}</Eyebrow>
          <h1 class="display-l mb-6">{entry.title}</h1>
          <div class="flex items-center gap-5 flex-wrap font-mono text-muted" style="font-size:12px">
            <time datetime={entry.date}>{entry.date}</time>
            <span class="flex items-center gap-1.5">
              <Icon name="clock" size={13} /> {entry.readTime} de lectura
            </span>
            <span class="flex items-center gap-1.5">
              <Icon name="eye" size={13} /> {entry.reads.toLocaleString('es')} lecturas
            </span>
          </div>
        </Section>
        <Section class="pb-12 max-w-4xl">
          <PH label="imagen principal" ratio="21/9" />
        </Section>
        <Section class="pb-12">
          <div class="prose mx-auto">
            {entry.body ? <div set:html={entry.body} /> : <p>{entry.excerpt}</p>}
            <div class="flex flex-wrap gap-2 mt-8 not-prose">
              {entry.tags.map((t) => (
                <span class="chip">#{t}</span>
              ))}
            </div>
          </div>
        </Section>
      </article>
```

- [ ] **Step 3: En `src/pages/publicaciones/[slug].astro`, envolver el `Section` de la ficha del libro**

Reemplazar la apertura (línea 97):

```astro
      <Section class="pb-16">
        <div class="grid lg:grid-cols-[0.8fr_1.2fr] gap-12 items-start">
```

por:

```astro
      <article>
        <Section class="pb-16">
          <div class="grid lg:grid-cols-[0.8fr_1.2fr] gap-12 items-start">
```

Y el cierre correspondiente (línea 167-168):

```astro
        </div>
      </Section>
```

por:

```astro
          </div>
        </Section>
      </article>
```

(El resto del bloque —líneas 98-166— no cambia de contenido, solo queda indentado un nivel más dentro de `<article>`; ajustar la indentación es opcional para Astro, pero mantenerla consistente con el resto del archivo.)

- [ ] **Step 4: Build**

Run: `pnpm build`
Expected: build exitoso, sin errores de sintaxis Astro.

- [ ] **Step 5: Verificación del outline del documento**

Run: `pnpm dev`, abrir un artículo, una entrada de Summa y una publicación.
DevTools → Elements → confirmar en cada una que existe un único `<article>` envolviendo el título `<h1>` y el cuerpo, y que no envuelve el formulario de contacto ni "anterior/siguiente" ni relacionados.

- [ ] **Step 6: Commit**

```bash
git add "src/pages/articulos/[slug].astro" "src/pages/summa/[slug].astro" "src/pages/publicaciones/[slug].astro"
git commit -m "fix(seo): envuelve el contenido de detalle en <article> semántico"
```

---

### Task 7: `llms.txt`

**Files:**
- Create: `public/llms.txt`

**Interfaces:** ninguna — archivo estático servido tal cual por Astro desde `public/`.

Sigue la convención [llmstxt.org](https://llmstxt.org): un `.md` en la raíz del sitio, con un resumen breve y enlaces a las secciones reales, para que un agente/LLM entienda de qué trata el sitio y a dónde ir sin tener que rastrear todo el HTML. No enumera artículos individuales (esos ya están en `sitemap-content.xml`) — solo las secciones y las reglas de uso del contenido, que es lo que `llms.txt` debe resolver y el sitemap no.

- [ ] **Step 1: Crear el archivo**

```markdown
# Luis Diego Guillén

> Psicólogo, científico cognitivo y escritor costarricense. Revista digital del pensamiento científico: psicología, divulgación, alfabetización cultural y diálogo democrático. Autor de «La alquimia de la Bestia» (Premio Nacional de Literatura Aquileo J. Echeverría, 2016) y «El néctar de las tinieblas».

Licencia de todo el contenido de este sitio: Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0). Uso permitido solo con fines educativos, académicos y de investigación no comercial, manteniendo el contenido íntegro y citando la fuente original. No se permite modificarlo ni darle uso comercial. Texto completo: /politica

## Secciones

- [El autor](/autor): biografía, trayectoria académica y premios de Luis Diego Guillén.
- [Artículos](/articulos): ensayos y divulgación científica publicados en el sitio.
- [Publicaciones](/publicaciones): novelas, divulgación científica, relatos breves, ensayos y colaboraciones del autor.
- [Podcasts](/podcasts): episodios en audio.
- [Multimedia](/multimedia): contenido en video y otros formatos.
- [Summa Scientiae](/summa): proyecto propio de divulgación y alfabetización científica.
- [Reseñas](/resenas): críticas y menciones externas verificables sobre la obra, publicadas en medios y revistas.
- [Mapa del sitio](/mapa): índice completo de páginas.

## Rastreo

- Sitemap: /sitemap-index.xml
- Sitemap de contenido dinámico (artículos, publicaciones, podcasts, multimedia, Summa Scientiae): /sitemap-content.xml
- robots.txt: /robots.txt

## Contacto

- Formulario: /contacto
- Correo: info@luisdiegoguillen.com
```

Guardar como `public/llms.txt`.

- [ ] **Step 2: Build**

Run: `pnpm build`
Expected: build exitoso; confirmar que `dist/client/llms.txt` (o la ruta equivalente que use el adaptador Cloudflare para `public/`) existe tras el build.

- [ ] **Step 3: Verificación**

Run: `pnpm dev`, abrir `http://localhost:4321/llms.txt`.
Expected: el navegador muestra el Markdown en texto plano, sin 404.

- [ ] **Step 4: Commit**

```bash
git add public/llms.txt
git commit -m "feat(agentic): añade llms.txt con resumen del sitio, licencia y secciones"
```

---

### Task 8: Lighthouse CI como gate de regresión (performance + a11y + best practices + SEO)

**Files:**
- Modify: `.github/workflows/pr-validation.yml`
- Create: `.lighthouserc.json`

**Interfaces:**
- Consumes: `pnpm build` + `pnpm preview` (ya definidos en `package.json`; el adaptador `@astrojs/cloudflare` sirve `astro preview` vía Miniflare local, sin necesitar `wrangler`/credenciales de Cloudflare — igual que `pnpm dev`).
- Produces: el job de CI falla si algún URL cae por debajo del umbral en performance/accessibility/best-practices/SEO.

Usa la acción `treosh/lighthouse-ci-action`, que trae su propio Lighthouse — no añade una dependencia nueva al `package.json` del proyecto (ladder: usar la acción, no instalar `@lhci/cli`).

URLs elegidas porque existen siempre, sin depender de contenido de WordPress en vivo (`VITE_CMS=mdx` es el modo por defecto en CI): la portada, `/autor`, y `/publicaciones/la-alquimia-de-la-bestia` (slug permanente, ver `PERMANENT_PUBLICATION_SLUGS` en `src/data/constants.ts` — existe sin importar el CMS activo).

- [ ] **Step 1: Crear la config de Lighthouse CI**

Crear `.lighthouserc.json` en la raíz del repo:

```json
{
  "ci": {
    "collect": {
      "staticDistDir": null,
      "url": [
        "http://localhost:4321/",
        "http://localhost:4321/autor",
        "http://localhost:4321/publicaciones/la-alquimia-de-la-bestia"
      ],
      "numberOfRuns": 1
    },
    "assert": {
      "preset": "lighthouse:no-pwa",
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.85 }],
        "categories:accessibility": ["error", { "minScore": 0.95 }],
        "categories:best-practices": ["error", { "minScore": 0.85 }],
        "categories:seo": ["error", { "minScore": 0.95 }]
      }
    },
    "upload": {
      "target": "temporary-public-storage"
    }
  }
}
```

- [ ] **Step 2: Añadir el job al workflow**

En `.github/workflows/pr-validation.yml`, añadir un segundo job (después del job `validate` existente):

```yaml
  lighthouse:
    name: lighthouse
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Configurar pnpm
        uses: pnpm/action-setup@v4

      - name: Configurar Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'pnpm'

      - name: Instalar dependencias
        run: pnpm install --frozen-lockfile

      - name: Compilar
        run: pnpm build

      - name: Levantar preview
        run: pnpm preview &

      - name: Esperar a que el servidor responda
        run: npx wait-on http://localhost:4321/ --timeout 60000

      - name: Lighthouse CI
        uses: treosh/lighthouse-ci-action@v11
        with:
          configPath: './.lighthouserc.json'
```

- [ ] **Step 3: Confirmar el puerto de `pnpm preview`**

Run: `pnpm build && pnpm preview`
Expected: la salida imprime la URL local (confirmar que es `http://localhost:4321/` — si el adaptador usa otro puerto, corregir `.lighthouserc.json` y el paso `wait-on` del workflow antes de continuar).
Detener el servidor con `Ctrl+C`.

- [ ] **Step 4: Primera corrida — calibrar los umbrales con los números reales**

Este paso es obligatorio antes de dar la tarea por terminada: los `minScore` del Step 1 son un punto de partida conservador, no el resultado medido.

Run: `pnpm build`, luego en otra terminal `pnpm preview`, luego:
`npx -y @lhci/cli@0.13 autorun --config=./.lighthouserc.json` (usa la config ya creada, sin necesitar el job de GitHub Actions para probarla localmente).
Expected: imprime un score 0–1 por categoría y por URL.
Anotar el score más bajo de cada categoría entre las 3 URLs, restarle 0.03 (margen contra ruido de ejecución), y ajustar `minScore` en `.lighthouserc.json` a ese valor si es menor que el umbral puesto en el Step 1 (nunca subirlo por encima de lo medido).

- [ ] **Step 5: Commit**

```bash
git add .lighthouserc.json .github/workflows/pr-validation.yml
git commit -m "ci: añade Lighthouse CI como gate de performance/a11y/best-practices/SEO"
```

---

## Self-Review

- **Cobertura:** cada eje pedido (performance, accessibility, best practices, SEO, agentic browsing) tiene al menos una tarea, salvo performance en solitario — que ya estaba resuelto (ver Diagnóstico) y queda cubierto por el gate de Lighthouse (Task 8) en vez de un cambio de código.
- **Sin placeholders:** cada Step trae el código exacto a escribir y el comando exacto de verificación; ninguno dice "similar a la tarea anterior" sin el bloque de código completo (Task 6, Steps 1 y 2, son deliberadamente casi idénticos porque los archivos fuente lo son).
- **Consistencia de tipos:** `reviewSchema` (Task 5) sigue la misma forma que `articleSchema`/`bookSchema` ya existentes en `schema.ts` (mismo patrón `SchemaContext` + objeto de opciones, mismo `toJsonLd` para serializar).
- **Riesgo más alto del plan:** Task 4 (CSP) es la única tarea que puede romper algo visible en producción si un origen de terceros falta. Su Step 3 exige navegar manualmente por las páginas que cargan cada script de terceros antes de dar la tarea por cerrada — no se debe saltar.

## Execution Handoff

Plan guardado en `docs/superpowers/plans/2026-09-17-perf-a11y-seo-agentic.md`. Dos opciones de ejecución:

1. **Subagent-Driven (recomendado)** — subagente nuevo por tarea, revisión entre tareas.
2. **Inline Execution** — ejecución en esta misma sesión con checkpoints por tarea.
