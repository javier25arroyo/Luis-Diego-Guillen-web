# WordPress Content Model

WordPress funciona como CMS headless. El cliente administra el contenido en WordPress Admin y el frontend Astro (SSR, `@astrojs/cloudflare`) consume la REST API en cada visita — ver `MIGRATION_ASTRO.md`.

## Requisitos

- `Advanced Custom Fields` para los campos editables.
- Un sistema para registrar Custom Post Types, por plugin o por código.
- Un plugin de seguridad con 2FA o rate limiting para el login.

## Custom Post Types

| CPT | REST base | Uso |
| --- | --- | --- |
| `articulo` | `articulo` | Artículos editoriales |
| `publicacion` | `publicacion` | Libros, ensayos y colaboraciones |
| `podcast` | `podcast` | Episodios de podcast |
| `multimedia` | `multimedia` | Videos, entrevistas y otros recursos audiovisuales |
| `resena` | `resena` | Reseñas externas |
| `summa` | `summa` | Entradas propias de Summa Scientiae |
| `recurso` | `recurso` | Publicaciones de Recursos y bibliotecas, con menú propio |

Cada CPT debe tener `show_in_rest=true`.

## Página de ajustes del sitio

El frontend también lee una página de ajustes globales por slug:

- `ajustes-del-sitio`
- `configuracion-del-sitio`
- `site-settings`

Si existe cualquiera de esos slugs, el frontend usa esa página para el texto visible del sitio. Si no existe, usa los valores locales de respaldo.

## Campos ACF por tipo

### `articulo`

| Field name | Type | Required | Uso |
| --- | --- | --- | --- |
| `category` | Text | Sí | Categoría visible en listados y detalle |
| `read_time` | Text | Sí | Tiempo de lectura |
| `reads` | Number | No | Contador de lecturas |
| `tags` | Text o repeater | No | Etiquetas del artículo |

La **imagen destacada** (opcional) sale en la tarjeta del artículo (listados y «Contenido relacionado»), al compartirlo en redes y en lo que leen los buscadores; el detalle no la muestra. Una imagen muy distinta de su marco (vertical, cuadrada) se muestra completa sobre fondo desenfocado en lugar de recortarse (`src/lib/image-fit.ts`).

### `publicacion`

| Field name | Type | Required | Uso |
| --- | --- | --- | --- |
| `cat` | Select | Sí | Categoría del catálogo |
| `genre` | Text | Sí | Género o subgénero |
| `year` | Text | Sí | Año de publicación |
| `pages` | Number | Sí | Número de páginas |
| `isbn` | Text | No | ISBN de la edición. No se muestra en la ficha: solo va en los datos estructurados (`Book`) que leen los buscadores |
| `publisher` | Text | Sí | Editorial |
| `awards` | Text | No | Premios, separados por `;`. Enlace opcional tras ` \| `: `Premio X \| https://…` |
| `backcover` | Textarea | Sí | Texto principal de la ficha |
| `review` | Textarea | No | Cita o reseña breve |
| `buy_url` | URL | No | Destino del botón "Obtener" bajo la portada; sin valor, el botón abre un correo al autor |

La **portada** no es un campo ACF: es la **imagen destacada** de la publicación (vertical 2:3). El frontend usa el tamaño `medium_large` que genera WordPress, o el original si es más chico. Sin imagen destacada se muestra un marcador con el título. Una imagen que no sea vertical (p. ej. una foto apaisada 3:2) no se recorta: se muestra completa sobre fondo desenfocado (`src/lib/image-fit.ts`).

La imagen destacada tiene que poder leerse por REST sin sesión. Un adjunto hereda el estado de la entrada desde la que se subió: si esa entrada sigue en borrador o está en la papelera, la API lo oculta y el sitio muestra el marcador. El mu-plugin `site-content.php` deja leer cualquier adjunto que sea imagen destacada de algo publicado.

Año, páginas, ISBN y premios también alimentan los datos estructurados `Book` de la ficha: vacíos, simplemente no se declaran.

El **orden** lo fija el cliente con el campo nativo «Orden» (`menu_order`, bloque «Atributos» de la barra derecha): número menor, primero. A igual valor, la más reciente primero, que es el orden de hoy mientras nadie lo use. Las reseñas usan el mismo campo y la misma regla (`rest_resena_query`). El mu-plugin `site-content.php` lo aplica a la REST (`rest_publicacion_query`), así que lo siguen el listado y su filtro por categoría, las 4 de la portada y «anterior/siguiente» del detalle. Para ordenar arrastrando en el listado de Publicaciones se recomienda el plugin gratuito «Simple Page Ordering», que escribe en ese mismo campo (probar al instalarlo: no se ha verificado con este tipo de contenido).

Valores válidos de `cat`:

- `novelas`
- `divulgacion`
- `relatos`
- `ensayos`
- `colaboraciones`

### `podcast`

| Field name | Type | Required | Uso |
| --- | --- | --- | --- |
| `category` | Text | Sí | Categoría visible |
| `duration` | Text | Sí | Duración del episodio |
| `plays` | Number | No | Reproducciones |
| `excerpt` | Textarea | Sí | Resumen breve |

Un enlace de Spotify, YouTube o Facebook pegado solo en un párrafo del contenido se muestra como reproductor en el recuadro de arriba de la página (sale del cuerpo). Sin enlace, el recuadro queda como placeholder.

### `multimedia`

| Field name | Type | Required | Uso |
| --- | --- | --- | --- |
| `category` | Text | Sí | Categoría visible |
| `duration` | Text | Sí | Duración visible |
| `plays` | Number | No | Reproducciones |
| `excerpt` | Textarea | Sí | Resumen breve |

Un enlace de YouTube o Facebook pegado solo en un párrafo del contenido se muestra como reproductor en el recuadro de arriba de la página (sale del cuerpo); si el cuerpo no tiene más texto, debajo se muestra el resumen. Solo con YouTube la página se declara como video a los buscadores (con la imagen destacada como miniatura). El video de Facebook tiene que ser público para que se reproduzca.


| Field name | Type | Required | Uso |
| --- | --- | --- | --- |
| `source` | Text | Sí | Medio o revista |
| `date_label` | Text | Sí | Fecha legible para audiencia |
| `about` | Text | Sí | Título de la obra reseñada, igual que en Publicaciones: con él se reconoce el libro si `pub_slug` queda vacío |
| `url` | URL | Sí | Enlace externo |
| `by` | Text | No | Persona autora de la reseña (crítico/a), no la de la obra |
| `excerpt` | Textarea | No | Texto completo de la reseña (fragmento aportado por la fuente) |
| `pub_slug` | Text | No | Slug de la `publicacion` reseñada, para mostrar su portada real |

### `recurso`

Menú propio **Recursos y bibliotecas**, separado de Summa Scientiae. Admite título,
editor de contenido, extracto, imagen destacada y revisiones.

| Campo ACF | Tipo | Obligatorio | Descripción |
| --- | --- | --- | --- |
| `category` | Select | Sí | `biblioteca-de-la-ciencia`, `para-comprender-mejor-la-ciencia`, `acceso-abierto-al-conocimiento` o `la-ciencia-en-imagenes-y-relatos` |
| `read_time` | Text | No | Tiempo de lectura |
| `reads` | Number | No | Contador de vistas (se muestra como «vistas») |
| `tags` | Text | No | Etiquetas separadas por comas |

Cada tarjeta abre `/recursos/<área>` con las publicaciones de esa área. El detalle
vive en `/recursos/<área>/<slug>` y muestra `content.rendered`. La imagen destacada
tiene prioridad sobre la ilustración del área. Solo se consulta contenido público;
una entrada inexistente devuelve 404 y una categoría incorrecta redirige a su URL
canónica. Guía de uso y activación: [Recursos y bibliotecas](recursos-y-bibliotecas.md).

### `summa`

| Field name | Type | Required | Uso |
| --- | --- | --- | --- |
| `category` | Select | Sí | Una de las 4 categorías editoriales: El espíritu de la ciencia, Comprendiendo la gran familia humana, Ciencia, cultura y sociedad, Psicología y cognición |
| `read_time` | Text | Sí | Tiempo de lectura |
| `reads` | Number | No | Contador de lecturas |
| `tags` | Text o repeater | No | Etiquetas de la entrada |

Título, slug, extracto, contenido e imagen destacada usan los campos nativos
de WordPress. A diferencia de `articulo`, la imagen destacada también sale en
el encabezado de la entrada, además de en su tarjeta, en «Contenido
relacionado» y al compartir; sin ella se usa la imagen de su categoría
(`summaEntryImage` en `src/lib/summa.ts`).

La categoría define la URL: `/summa/<categoría>` lista sus entradas y
`/summa/<categoría>/<slug>` es el detalle. Nombres, frases e imágenes de las 4
categorías viven en `SUMMA_CATEGORIES` (`src/data/constants.ts`). Una entrada
cuya categoría no sea ninguna de las 4 no aparece en el sitio. La URL antigua
`/summa/<slug>` redirige con 301 a la nueva.

## Campos ACF de la página de ajustes del sitio

Estos campos alimentan la portada, el autor, Summa, el pie de página y el contacto.

| Field name | Type | Required | Uso |
| --- | --- | --- | --- |
| `site_name` | Text | Sí | Nombre del sitio |
| `roles` | Text | No | Línea descriptiva del autor |
| `tagline` | Text | No | Lema del sitio |
| `email` | Email | Sí | Correo de contacto |
| `license` | Text | No | Texto de licencia |
| `nav_items` | Repeater | Sí | Navegación principal |
| `home_hero_eyebrow` | Text | No | Línea pequeña del hero |
| `home_hero_title` | Textarea | No | Título principal del hero |
| `home_hero_lead` | Textarea | No | Texto introductorio del hero |
| `home_featured_title` | Text | No | Destacado de portada |
| `home_featured_slug` | Text | No | Slug del artículo destacado |
| `home_image_label` | Text | No | Texto alterno del placeholder de portada |
| `home_news` | Repeater | No | Carrusel "Últimas noticias" (`date`, `text`, `url` opcional). Vacío: se arma con lo último publicado en el sitio |
| `home_stats` | Repeater | No | Estadísticas de la portada |
| `home_articles_eyebrow` | Text | No | Eyebrow de artículos recientes |
| `home_publications_eyebrow` | Text | No | Eyebrow de publicaciones |
| `home_summa_eyebrow` | Text | No | Eyebrow de Summa |
| `home_summa_title` | Text | No | Título del bloque Summa |
| `home_summa_lead` | Textarea | No | Texto del bloque Summa |
| `home_podcasts_eyebrow` | Text | No | Eyebrow de podcasts |
| `home_multimedia_eyebrow` | Text | No | Eyebrow de multimedia |
| `home_newsletter_eyebrow` | Text | No | Eyebrow del newsletter |
| `home_newsletter_title` | Text | No | Título del newsletter |
| `home_newsletter_lead` | Textarea | No | Texto del newsletter |
| `author_eyebrow` | Text | No | Eyebrow de la página autor |
| `author_name` | Text | No | Nombre visible del autor |
| `author_intro` | Repeater o textarea | No | Párrafos de presentación |
| `author_stats` | Repeater | No | Estadísticas del autor |
| `author_signature` | Text | No | Nombre bajo la firma |
| `author_portrait` | Imagen | No | Retrato del autor (portada y `/autor`); sin valor, el sitio usa el retrato incluido en el código |
| `author_portrait_label` | Text | No | Etiqueta del retrato |
| `author_gallery_labels` | Repeater | No | Etiquetas de imágenes secundarias |
| `author_articles_cta` | Text | No | Botón a artículos |
| `author_publications_cta` | Text | No | Botón a publicaciones |
| `summa_eyebrow` | Text | No | Eyebrow de Summa |
| `summa_title` | Text | No | Título de Summa |
| `summa_intro` | Textarea | No | Introducción de Summa |
| `summa_areas` | Repeater | No | Tarjetas de recursos (`slug` como área vinculada estable, `title`, `desc`, `image` opcional); sin imagen se usa la ilustración local del área |
| `summa_resources_title` | Text | No | Título de recursos |
| `footer_eyebrow` | Text | No | Eyebrow del pie |
| `footer_summary` | Textarea | No | Resumen del sitio en el pie |
| `footer_features` | Repeater | No | Accesos rápidos del pie |
| `footer_columns` | Repeater | No | Columnas de enlaces del pie |
| `footer_subscribe_label` | Text | No | Botón de suscripción |
| `footer_email_label` | Text | No | Botón de correo |
| `footer_legal` | Textarea | No | Texto legal del pie (admite HTML: `<a>`, `<strong>`) |
| `social_facebook`, `social_instagram`, `social_spotify`, `social_youtube`, `social_x`, `social_linkedin` | URL | No | Redes del bloque «Síganos» del pie. A diferencia del resto de campos, **vacío = la red no se muestra**; solo si WordPress no trae el campo se usa la URL del código (`SOCIAL` en `src/data/constants.ts`) |
| `contact_eyebrow` | Text | No | Eyebrow de contacto |
| `contact_title` | Text | No | Título de contacto |
| `contact_intro` | Textarea | No | Introducción de contacto |
| `contact_policy` | Textarea | No | Política de convivencia |
| `policy_license` | WYSIWYG | No | Licencia de contenido (página `/politica`) |
| `policy_participation` | WYSIWYG | No | Participación y convivencia (página `/politica`) |
| `policy_privacy` | WYSIWYG | No | Privacidad y protección de datos (página `/politica`) |

Los tres campos `policy_*` alimentan `src/pages/politica.astro` y se insertan como HTML (`set:html`), no con la convención `_texto_` de énfasis — admiten títulos, listas y negrita desde el editor. Contenido legal aprobado por el cliente: ver [concepto-sitio-web-mandamientos.md](../concepto-sitio-web-mandamientos.md) secciones 3 y 4 para el texto canónico.

## Respaldo en el código

WordPress manda. Las obras «El néctar de las tinieblas» y «La alquimia de la Bestia» (`src/data/publications/p7.mdx`, `p8.mdx`) y sus reseñas reales (`REVIEWS` en `src/data/constants.ts`) existen también en el código, **solo como respaldo**: se usan únicamente cuando la API de WordPress no responde (caída, error HTTP o `VITE_WORDPRESS_API_URL` sin configurar). Si WordPress responde sin una entrada (borrador, papelera, no cargada), el sitio no la muestra: el cliente puede despublicar o cambiar esas obras.

## Siembra inicial

Para que el cliente encuentre en WordPress el contenido que hoy vive en el código (página «Ajustes del sitio», las dos obras con su portada, sus reseñas y el retrato del autor) existe una siembra desechable: `node scripts/wordpress/build-seed.mjs` genera `wordpress-config/mu-plugins/ldg-seed-data.json`, y `wordpress-config/mu-plugins/ldg-seed.php` añade **Herramientas → «Sembrar contenido inicial»** (solo administradores). Es idempotente: no pisa campos con valor ni recrea entradas existentes. No siembra `year` ni `pages` de las obras ni `nav_items`. Pasos en `docs/guia-wordpress-hostgator.md` §6.5.

## Reglas de slugs

- No cambiar los slugs ya publicados.
- Si se cambia un slug, actualizar también los enlaces internos y el contenido relacionado.
- Al republicar un texto del sitio anterior como `articulo`, usar **el mismo slug que tenía** (p. ej. `la-angustia-de-la-lucidez`): su dirección vieja `/<slug>/`, la que Google tiene indexada, redirige sola con 301 a `/articulos/<slug>` (`legacyArticleRedirect` en `src/middleware.ts`).

## Relación con el frontend

- `VITE_CMS=wordpress` activa el CMS remoto.
- `VITE_WORDPRESS_API_URL` debe apuntar a la base `wp-json/wp/v2`.
- Si la página de ajustes no existe, el frontend usa los valores locales de respaldo.
