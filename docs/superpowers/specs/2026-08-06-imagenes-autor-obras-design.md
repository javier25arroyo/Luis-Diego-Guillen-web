# Imágenes permanentes: retrato del autor y portadas de sus obras

Fecha: 2026-08-06
Rama: `feature/forms`

## Contexto

El sitio (Astro 6, adaptador Cloudflare, `output: server`) renderiza hoy todas
las imágenes como *placeholders* CSS: el componente `PH` (etiqueta sobre fondo
gris) y, en `BookCard`, un degradado oscuro (`--cover-1` → `--cover-2`) con el
título del libro superpuesto en texto. No existe ninguna imagen real en el
repositorio ni campo de imagen en el modelo de datos (`Publication`, `author`).

El cliente entregó tres imágenes que "nunca cambian":

- `autor.jpeg` — retrato del autor (400×400, JPEG, 22 KB).
- `el-nectar-de-las-tinieblas.jpeg` — portada de la obra (652×1024, JPEG, 55 KB).
- `la-alquimia-de-la-Bestia.jpeg` — portada de la obra (910×1600, JPEG, 294 KB).

Origen local (respaldo del usuario, fuera del repo): `G:\Imagenes\Trabajo\Diego`.

Las dos portadas son arte publicado real (Uruk Editores, colección Sulayom) con
el título ya impreso en la ilustración. No deben recolorearse ni alterarse.

## Objetivo

Incorporar las tres imágenes como activos estáticos permanentes, optimizadas
para no comprometer el rendimiento y enmarcadas de forma coherente con la paleta
y la tipografía del sitio, sin modificar el arte de las portadas.

## Decisiones

1. **Formato/optimización.** Pre-optimizar a **WebP** con `sharp` (ya disponible
   como dependencia). Servir estáticas desde `public/images/`. Sin fallback JPEG
   (soporte WebP ~98 %). Los JPEG originales permanecen solo como respaldo en la
   ruta local del usuario, no en el repositorio.

   | Activo | Origen | Destino | Peso objetivo |
   |---|---|---|---|
   | Retrato | 400×400 | `autor.webp` (400×400, q80) | ~12–18 KB |
   | El néctar… | 652×1024 | `el-nectar-de-las-tinieblas.webp` (nativo, q80) | ~35–45 KB |
   | La alquimia… | 910×1600 | `la-alquimia-de-la-bestia.webp` (cap 800 px de ancho, q78) | ~45–65 KB |

   Total aproximado: 371 KB → ~90–120 KB.

2. **Tratamiento visual.** Fiel al original + marco del sitio; nada de recolorear.
   - Portadas: `<img>` con `object-fit: cover` dentro del marco 2:3 existente de
     `BookCard` (esquinas `rounded-token`, sombra `--hairline`, overlay terracota
     "Ver ficha" al *hover*). **No** se superpone el título en texto cuando hay
     portada real (evita duplicarlo). Debajo se mantiene género + título en la
     tipografía del sitio.
   - Retrato: `<img>` con `object-fit: cover` y `object-position` centrado en el
     rostro, en el marco 1:1 de `AuthorBox` (92 px) y en el marco 3:4 de la página
     de autor. La galería de la página de autor y el *hero* de la portada
     (`index.astro`) quedan como placeholder: no se entregaron esas imágenes.

3. **Modelo de datos.** Campos opcionales para que los placeholders existentes
   sigan funcionando sin cambios:
   - `Publication.cover?: string` (ruta absoluta bajo `/images/…`).
   - `SiteContent.author.portrait?: string`.

4. **Entradas de libro reales.** Las portadas se atan a dos publicaciones nuevas
   (`p7.mdx`, `p8.mdx`). Solo se rellenan datos **verificables en la portada**:
   título, `genre: "Novela"`, `publisher: "Uruk Editores"`, `cover`. Los campos
   `year`, `pages` y `backcover` se dejan vacíos (no se inventan) y la interfaz
   los oculta mediante guardas. El cliente los completará con datos reales.

5. **Reproducibilidad.** Un script `scripts/optimizar-imagenes.mjs` (sharp)
   documenta y reproduce la conversión desde el directorio de origen.

## Cambios por archivo

**Activos**
- `public/images/autor.webp`, `public/images/el-nectar-de-las-tinieblas.webp`,
  `public/images/la-alquimia-de-la-bestia.webp` (generados).
- Se eliminan las copias `.jpeg` intermedias de `public/images/` (solo WebP).
- `scripts/optimizar-imagenes.mjs` — conversión con sharp (origen → WebP).

**Datos / modelo**
- `src/cms/types.ts` — añadir `cover?: string` a `Publication`.
- `src/cms/site-content.ts` — añadir `portrait?: string` a la interfaz `author` y
  el valor `'/images/autor.webp'`.
- `src/cms/adapters/mdx.ts` — el *frontmatter* mapea directo a `Publication`, por
  lo que `cover` fluye solo. Ajustar el comparador de `getPublications` para que
  los años vacíos (`Number('') → NaN`) ordenen al final en lugar de posición
  indefinida.
- `src/data/publications/p7.mdx` — "El néctar de las tinieblas".
- `src/data/publications/p8.mdx` — "La alquimia de la Bestia".

**Componentes / páginas**
- `src/components/BookCard.astro` — si `pub.cover`: renderizar `<img>`
  (`width`/`height`, `loading="lazy"`, `decoding="async"`,
  `alt="Portada de «{título}»"`) en lugar del degradado + título; conservar el
  overlay de *hover*. Si no, placeholder actual.
- `src/components/AuthorBox.astro` — si `site.author.portrait`: `<img>` en el
  marco 1:1; si no, `PH`.
- `src/pages/autor.astro` — si `site.author.portrait`: `<img>` en el marco 3:4
  del retrato; si no, `PH`. Galería sin cambios.
- `src/pages/publicaciones/[slug].astro` — guardas: omitir las filas «Año» y
  «Páginas» cuando el valor está vacío/`0`; omitir el párrafo de contraportada
  cuando `backcover` está vacío; usar una descripción SEO genérica de reserva
  cuando `backcover` está vacío.

## Accesibilidad y rendimiento

- `alt` descriptivo en cada `<img>` (portada del libro; retrato del autor).
- Atributos `width`/`height` para reservar espacio (evita *layout shift*).
- `loading="lazy"` y `decoding="async"` en imágenes no críticas.
- El marco existente (borde `--hairline`) evita que las portadas "floten" sobre
  la superficie oscura en modo oscuro.

## Verificación

- `pnpm build` (o servidor de desarrollo) compila sin errores de tipos.
- Vista previa: la rejilla de publicaciones muestra las dos portadas; la página
  de autor y `AuthorBox` muestran el retrato; comprobación en modo claro y oscuro.
- Las dos entradas nuevas con metadatos vacíos se ven correctas (sin filas «Año
  0» / «Páginas 0» ni contraportada vacía).
- Peso de imágenes reducido respecto a los JPEG originales.

## Fuera de alcance

- *Hero* de `index.astro` y galería de la página de autor (sin imágenes
  entregadas).
- Rellenar año/páginas/sinopsis de las obras (datos del cliente, pendientes).
- Depurar las publicaciones de relleno `p1`–`p6`.
