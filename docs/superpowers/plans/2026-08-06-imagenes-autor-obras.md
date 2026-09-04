# Imágenes permanentes (retrato del autor y portadas) — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Incorporar tres imágenes permanentes (retrato del autor y dos portadas de sus obras) como activos WebP optimizados y renderizarlas con el marco visual del sitio, sin alterar el arte de las portadas.

**Architecture:** Los activos se pre-optimizan a WebP con `sharp` y se sirven estáticos desde `public/images/`. El modelo de datos gana campos opcionales (`Publication.cover`, `author.portrait`); los componentes renderizan `<img>` cuando el campo existe y conservan el placeholder actual cuando no. Dos publicaciones nuevas (`p7`, `p8`) atan las portadas, con metadatos no verificables vacíos y guardas de UI.

**Tech Stack:** Astro 6 (adaptador Cloudflare, `output: server`), TypeScript, MDX para contenido, `sharp` para conversión de imágenes, Vitest para pruebas.

## Global Constraints

- **Formato:** solo WebP; sin fallback JPEG. Los JPEG originales no entran al repositorio.
- **No inventar datos:** `year`, `pages`, `backcover` de `p7`/`p8` van vacíos; la UI los oculta con guardas.
- **No alterar el arte:** las portadas se muestran fieles (sin recolorear, sin superponer el título en texto).
- **Campos opcionales:** `cover?` y `portrait?` no deben romper las publicaciones/placeholder existentes.
- **Contenido en español**, respetando tildes y comillas angulares («…»).
- **Seguir patrones existentes** de componentes (`withBase`, clases utilitarias, `rounded-token`).
- Directorio de origen de las imágenes (fuera del repo): `G:\Imagenes\Trabajo\Diego`
  con `autor.jpeg`, `el-nectar-de-las-tinieblas.jpeg`, `la-alquimia-de-la-Bestia.jpeg`.

---

### Task 1: Generar los activos WebP

**Files:**
- Create: `scripts/optimizar-imagenes.mjs`
- Create (generado): `public/images/autor.webp`, `public/images/el-nectar-de-las-tinieblas.webp`, `public/images/la-alquimia-de-la-bestia.webp`
- Delete: copias intermedias `public/images/*.jpeg` si existen.

**Interfaces:**
- Produces: rutas públicas `/images/autor.webp`, `/images/el-nectar-de-las-tinieblas.webp`, `/images/la-alquimia-de-la-bestia.webp` que consumen las tareas 3, 4 y 5.

- [ ] **Step 1: Escribir el script de conversión**

Crear `scripts/optimizar-imagenes.mjs`:

```js
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

// Uso: node scripts/optimizar-imagenes.mjs <directorioOrigen>
// Convierte los 3 activos permanentes del autor a WebP en public/images/.
const srcDir = process.argv[2]
if (!srcDir) {
  console.error('Falta el directorio de origen. Uso: node scripts/optimizar-imagenes.mjs <dir>')
  process.exit(1)
}

const outDir = join('public', 'images')
await mkdir(outDir, { recursive: true })

const jobs = [
  { in: 'autor.jpeg', out: 'autor.webp', width: 400, quality: 80 },
  { in: 'el-nectar-de-las-tinieblas.jpeg', out: 'el-nectar-de-las-tinieblas.webp', width: null, quality: 80 },
  { in: 'la-alquimia-de-la-Bestia.jpeg', out: 'la-alquimia-de-la-bestia.webp', width: 800, quality: 78 },
]

for (const job of jobs) {
  let pipeline = sharp(join(srcDir, job.in))
  if (job.width) pipeline = pipeline.resize({ width: job.width, withoutEnlargement: true })
  const info = await pipeline.webp({ quality: job.quality }).toFile(join(outDir, job.out))
  console.log(`${job.out}: ${info.width}x${info.height}, ${(info.size / 1024).toFixed(1)} KB`)
}
```

- [ ] **Step 2: Ejecutar el script**

Run: `node scripts/optimizar-imagenes.mjs "G:/Imagenes/Trabajo/Diego"`
Expected: imprime tres líneas con dimensiones y peso; `autor.webp` ~400x400, `la-alquimia-de-la-bestia.webp` ancho 800, cada uno bajo ~65 KB.

- [ ] **Step 3: Eliminar las copias JPEG intermedias**

Nota: los `.jpeg` están **trackeados** (se commitearon por accidente antes),
por lo que hay que quitarlos del índice, no solo del disco.

Run: `git rm --quiet public/images/*.jpeg`
Expected: `public/images/` contiene solo los tres `.webp`; las eliminaciones de
los `.jpeg` quedan preparadas (*staged*).

- [ ] **Step 4: Verificar los activos**

Run: `ls -la public/images`
Expected: tres archivos `.webp`; suma total ~90–120 KB.

- [ ] **Step 5: Commit**

```bash
git add scripts/optimizar-imagenes.mjs public/images
git commit -m "feat: activos WebP optimizados (retrato del autor y portadas)"
```

---

### Task 2: Campos de imagen en el modelo de datos

**Files:**
- Modify: `src/cms/types.ts` (interface `Publication`)
- Modify: `src/cms/site-content.ts` (interface `author`)

**Interfaces:**
- Produces: `Publication.cover?: string` (consumido por tareas 3 y 4) y `SiteContent['author'].portrait?: string` (consumido por tarea 5).

- [ ] **Step 1: Añadir `cover` a `Publication`**

En `src/cms/types.ts`, dentro de `interface Publication`, tras `review?: string`:

```ts
  review?: string
  cover?: string
```

- [ ] **Step 2: Añadir `portrait` a la interfaz `author`**

En `src/cms/site-content.ts`, en la interfaz del campo `author` (bloque `author: { … }` de tipos, junto a `portraitLabel: string`):

```ts
    portraitLabel: string
    portrait?: string
```

- [ ] **Step 3: Verificar tipos**

Run: `pnpm build`
Expected: compila sin errores de TypeScript (aún no hay cambios de render, solo tipos opcionales).

- [ ] **Step 4: Commit**

```bash
git add src/cms/types.ts src/cms/site-content.ts
git commit -m "feat: campos opcionales cover/portrait en el modelo"
```

---

### Task 3: Entradas de libro `p7`/`p8` + guardas de metadatos vacíos

**Files:**
- Create: `src/data/publications/p7.mdx`, `src/data/publications/p8.mdx`
- Modify: `src/pages/publicaciones/[slug].astro` (meta condicional, backcover condicional, descripción SEO de reserva, portada)

**Interfaces:**
- Consumes: `Publication.cover` (Task 2); rutas WebP (Task 1).
- Produces: dos páginas `/publicaciones/el-nectar-de-las-tinieblas` y `/publicaciones/la-alquimia-de-la-bestia` que renderizan sin filas vacías.

- [ ] **Step 1: Crear `p7.mdx`**

`src/data/publications/p7.mdx`:

```mdx
---
id: "p7"
slug: "el-nectar-de-las-tinieblas"
cat: "novelas"
title: "El néctar de las tinieblas"
genre: "Novela"
year: ""
pages: 0
publisher: "Uruk Editores"
awards: ""
backcover: ""
cover: "/images/el-nectar-de-las-tinieblas.webp"
---
```

- [ ] **Step 2: Crear `p8.mdx`**

`src/data/publications/p8.mdx`:

```mdx
---
id: "p8"
slug: "la-alquimia-de-la-bestia"
cat: "novelas"
title: "La alquimia de la Bestia"
genre: "Novela"
year: ""
pages: 0
publisher: "Uruk Editores"
awards: ""
backcover: ""
cover: "/images/la-alquimia-de-la-bestia.webp"
---
```

- [ ] **Step 3: Guardar filas de metadatos vacías**

En `src/pages/publicaciones/[slug].astro`, reemplazar el bloque `const meta …` (líneas ~33-41) por:

```ts
const meta: [string, string | number][] = []
if (pub) {
  meta.push(['Género', pub.genre])
  meta.push(['Editorial', pub.publisher])
  if (pub.year) meta.push(['Año', pub.year])
  if (pub.pages) meta.push(['Páginas', pub.pages])
  if (pub.awards) meta.push(['Galardones', pub.awards])
}
```

- [ ] **Step 4: Descripción SEO de reserva**

En el mismo archivo, tras el bloque `meta`, añadir:

```ts
const seoDescription = pub
  ? (pub.backcover || `${pub.genre} de Luis Diego Guillén publicada por ${pub.publisher}.`)
  : ''
```

Sustituir en el `bookSchema` `description: pub.backcover` por `description: seoDescription`, y en `<Layout>` `ogDescription={pub.backcover}` / `description={pub.backcover}` por `ogDescription={seoDescription}` / `description={seoDescription}`.

- [ ] **Step 5: Guardar el párrafo de contraportada**

Reemplazar (líneas ~102-104):

```astro
            <div class="prose">
              <p>{pub.backcover}</p>
            </div>
```

por:

```astro
            {pub.backcover && (
              <div class="prose">
                <p>{pub.backcover}</p>
              </div>
            )}
```

- [ ] **Step 6: Portada en la ficha de detalle**

Reemplazar el `<PH label="portada" … />` (líneas ~85-90) por:

```astro
                {pub.cover ? (
                  <img
                    src={withBase(pub.cover)}
                    alt={`Portada de «${pub.title}»`}
                    decoding="async"
                    class="w-full h-full object-cover"
                  />
                ) : (
                  <PH
                    label="portada"
                    ratio="2/3"
                    class="h-full !rounded-none"
                    style="background:linear-gradient(160deg, var(--cover-1) 0%, var(--cover-2) 100%)"
                  />
                )}
```

(`withBase` ya está importado en este archivo.)

- [ ] **Step 7: Verificar build y páginas**

Run: `pnpm build`
Expected: compila; el log de rutas prerenderizadas incluye `publicaciones/el-nectar-de-las-tinieblas` y `publicaciones/la-alquimia-de-la-bestia`.

- [ ] **Step 8: Verificar render en vista previa**

Levantar el servidor de desarrollo y visitar `/publicaciones/el-nectar-de-las-tinieblas`. Confirmar: portada visible, `Género`/`Editorial` presentes, sin filas `Año`/`Páginas`, sin párrafo de contraportada vacío.

- [ ] **Step 9: Commit**

```bash
git add src/data/publications/p7.mdx src/data/publications/p8.mdx "src/pages/publicaciones/[slug].astro"
git commit -m "feat: entradas de libro reales con portada y guardas de metadatos"
```

---

### Task 4: Render de portada en `BookCard`

**Files:**
- Modify: `src/components/BookCard.astro`

**Interfaces:**
- Consumes: `Publication.cover` (Task 2); rutas WebP (Task 1).

- [ ] **Step 1: Render condicional de la portada**

En `src/components/BookCard.astro`, reemplazar el `<div class="ph … ">…</div>` (el bloque del degradado con `{pub.title}` y `{pub.year}`) por:

```astro
    {pub.cover ? (
      <img
        src={withBase(pub.cover)}
        alt={`Portada de «${pub.title}»`}
        loading="lazy"
        decoding="async"
        class="absolute inset-0 w-full h-full object-cover"
      />
    ) : (
      <div
        class="ph absolute inset-0 !rounded-none flex-col gap-2 p-5 justify-end items-start"
        style="background:linear-gradient(160deg, var(--cover-1) 0%, var(--cover-2) 100%)"
      >
        <span class="font-display" style="font-size:1.05rem;color:var(--page);line-height:1.15">{pub.title}</span>
        <span class="font-mono" style="font-size:9px;color:color-mix(in oklab, var(--page) 50%, transparent)">{pub.year}</span>
      </div>
    )}
```

(`withBase` ya está importado en este archivo. El overlay de *hover* "Ver ficha" queda intacto debajo.)

- [ ] **Step 2: Verificar en vista previa**

Levantar el servidor y visitar `/publicaciones`. Confirmar: las tarjetas de "El néctar de las tinieblas" y "La alquimia de la Bestia" muestran la portada real; las de relleno mantienen el degradado con título; el *hover* "Ver ficha" funciona en ambas.

- [ ] **Step 3: Commit**

```bash
git add src/components/BookCard.astro
git commit -m "feat: BookCard muestra la portada real cuando existe"
```

---

### Task 5: Render del retrato del autor

**Files:**
- Modify: `src/cms/site-content.ts` (valor `portrait`)
- Modify: `src/components/AuthorBox.astro`
- Modify: `src/pages/autor.astro`

**Interfaces:**
- Consumes: `author.portrait` (Task 2); `/images/autor.webp` (Task 1).

- [ ] **Step 1: Fijar el valor del retrato**

En `src/cms/site-content.ts`, en el objeto `DEFAULT_SITE_CONTENT.author` (junto a `portraitLabel: 'retrato del autor',`):

```ts
    portraitLabel: 'retrato del autor',
    portrait: '/images/autor.webp',
```

- [ ] **Step 2: Render en `AuthorBox`**

En `src/components/AuthorBox.astro`, reemplazar la línea del `<PH … 92px />` por:

```astro
  {site.author.portrait ? (
    <div class="shrink-0 rounded-token overflow-hidden" style="width:92px;aspect-ratio:1/1">
      <img src={withBase(site.author.portrait)} alt={`Retrato de ${site.author.name}`} loading="lazy" decoding="async" class="w-full h-full object-cover" />
    </div>
  ) : (
    <PH label={site.author.portraitLabel} ratio="1/1" class="shrink-0" style="width:92px" />
  )}
```

(`withBase` ya está importado en este archivo.)

- [ ] **Step 3: Importar `withBase` en `autor.astro`**

En `src/pages/autor.astro`, añadir a los imports:

```ts
import { withBase } from '../lib/base'
```

- [ ] **Step 4: Render del retrato en `autor.astro`**

Reemplazar `<PH label={site.author.portraitLabel} ratio="3/4" class="mb-4" />` por:

```astro
          {site.author.portrait ? (
            <div class="mb-4 rounded-token overflow-hidden" style="aspect-ratio:3/4">
              <img src={withBase(site.author.portrait)} alt={`Retrato de ${site.author.name}`} decoding="async" class="w-full h-full object-cover" style="object-position:center" />
            </div>
          ) : (
            <PH label={site.author.portraitLabel} ratio="3/4" class="mb-4" />
          )}
```

(La galería 1:1 de abajo queda como placeholder: no se entregaron esas imágenes.)

- [ ] **Step 5: Verificar en vista previa**

Levantar el servidor y visitar `/autor` (retrato 3:4 arriba) y un artículo con `AuthorBox` (p. ej. `/articulos/...`, retrato 1:1 de 92 px). Confirmar que ambos muestran la foto, encuadrada en el rostro.

- [ ] **Step 6: Commit**

```bash
git add src/cms/site-content.ts src/components/AuthorBox.astro src/pages/autor.astro
git commit -m "feat: retrato del autor en AuthorBox y pagina de autor"
```

---

### Task 6: Verificación integral

**Files:** ninguno (solo verificación).

- [ ] **Step 1: Build limpio**

Run: `pnpm build`
Expected: sin errores; incluye las nuevas rutas de publicación.

- [ ] **Step 2: Revisión visual claro/oscuro**

En vista previa, revisar en modo claro y oscuro: `/` (rejilla de obras), `/publicaciones`, las dos fichas de libro y `/autor`. Confirmar que las portadas no "flotan" sobre superficie oscura (el borde `--hairline` del marco las contiene) y que el retrato se ve nítido.

- [ ] **Step 3: Comprobar pesos**

Run: `ls -la public/images`
Expected: los tres WebP suman ~90–120 KB (frente a ~371 KB de los JPEG originales).

- [ ] **Step 4: Ejecutar pruebas existentes**

Run: `pnpm test`
Expected: la suite de Vitest existente sigue en verde (sin regresiones).

---

## Notas para el cliente (fuera de alcance del plan)

- `year`, `pages` y la contraportada de las dos obras quedan pendientes de datos
  reales del cliente; hoy se ocultan por las guardas.
- Las publicaciones de relleno `p1`–`p6` siguen presentes. Como las obras reales
  no tienen año, ordenan al final de la rejilla (`Number('') === 0`). Al depurar
  los placeholders o al añadir el año real, el orden se corrige solo.
- El *hero* de la portada y la galería de la página de autor siguen en placeholder
  a la espera de esas imágenes.

## Self-Review

- **Cobertura del spec:** optimización WebP (Task 1) ✓; tratamiento visual fiel +
  marco, sin título superpuesto (Tasks 3-5) ✓; campos opcionales (Task 2) ✓;
  entradas reales con metadatos vacíos + guardas (Task 3) ✓; hero/galería fuera de
  alcance ✓; verificación claro/oscuro y pesos (Task 6) ✓.
- **Placeholders:** cada paso incluye código o comando concreto; sin TBD.
- **Consistencia de tipos:** `cover?: string` y `portrait?: string` definidos en
  Task 2 y usados con los mismos nombres en Tasks 3-5; rutas WebP idénticas entre
  Task 1 (salida) y Tasks 3-5 (consumo).
