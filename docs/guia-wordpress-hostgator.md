# Guía de conexión a WordPress y despliegue en HostGator

Esta guía cubre:

1. Levantar el stack local de WordPress con Docker.
2. Conectar el frontend a WordPress.
3. Checklist de campos ACF por cada CPT y para la página de ajustes del sitio.
4. Verificación funcional.
5. Despliegue en producción con HostGator.

## 1. Requisitos

- Node.js 20 o superior.
- `pnpm`.
- Docker Desktop o Docker Engine con `docker compose`.
- Un sitio WordPress local para desarrollo o un WordPress remoto para producción.
- Acceso a cPanel en HostGator para la puesta en producción.

## 2. Levantar el WordPress local

### 2.1. Copiar variables de entorno

El stack local de WordPress se configura con `/.env.wordpress`.

```powershell
Copy-Item .env.wordpress.example .env.wordpress
```

Revisa al menos estas variables:

- `COMPOSE_PROJECT_NAME`
- `WORDPRESS_DB_NAME`
- `WORDPRESS_DB_USER`
- `WORDPRESS_DB_PASSWORD`
- `MYSQL_ROOT_PASSWORD`
- `WORDPRESS_PROJECT_PORT`
- `WORDPRESS_PMA_PORT`
- `WORDPRESS_MAILPIT_HTTP_PORT`

El ejemplo del repo usa estos puertos:

- WordPress: `18100`
- phpMyAdmin: `18180`
- Mailpit: `18125`

### 2.2. Arrancar los contenedores

```powershell
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml up -d --build
```

Verifica que los servicios estén arriba:

```powershell
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml ps
```

### 2.3. Entrar al sitio WordPress

- WordPress: `http://localhost:18100`
- Admin: `http://localhost:18100/wp-admin`
- phpMyAdmin: `http://localhost:18180`
- Mailpit: `http://localhost:18125`

### 2.4. Punto importante sobre puertos

El compose local expone WordPress en el puerto `18100` (`WORDPRESS_PROJECT_PORT`, ver `.env.wordpress.example`). El frontend Astro no usa un proxy de desarrollo: en SSR consulta `VITE_WORDPRESS_API_URL` directamente. Para desarrollo local contra el WordPress de Docker, esa variable debe apuntar a `http://localhost:18100/wp-json/wp/v2` (ver sección 3.1).

## 3. Conectar el frontend a WordPress

### 3.1. Activar el modo WordPress

En `/.env.local` o en el archivo de entorno que uses para desarrollo:

```env
VITE_CMS=wordpress
VITE_WORDPRESS_API_URL=/wp-json/wp/v2
```

Si el WordPress está en otro dominio o subdominio en producción, aquí debe ir una URL absoluta:

```env
VITE_WORDPRESS_API_URL=https://cms.tudominio.com/wp-json/wp/v2
```

### 3.2. Instalar dependencias

```powershell
pnpm install
```

### 3.3. Levantar el frontend

```powershell
pnpm dev
```

### 3.4. Probar que el frontend usa WordPress

Abre el sitio y revisa:

- Home
- Artículos
- Publicaciones
- Podcasts
- Multimedia
- Reseñas
- Autor
- Contacto

Si WordPress no responde, el repo usa contenido por defecto como fallback, así que una página “visible” no prueba por sí sola la integración. Debes validar las llamadas de red.

## 4. Checklist de campos WordPress

## 4.1. Tipos de contenido personalizados

El frontend espera estos post types:

- `articulo`
- `publicacion`
- `podcast`
- `multimedia`
- `resena`

Además, necesita una página de ajustes del sitio con uno de estos slugs:

- `ajustes-del-sitio`
- `configuracion-del-sitio`
- `site-settings`

## 4.2. Checklist general para todos los CPT

Antes de crear contenido, verifica:

- El post type está registrado con `show_in_rest: true`.
- El slug REST coincide exactamente con el esperado por el frontend.
- El título está publicado.
- La fecha de publicación existe.
- El editor devuelve `content.rendered` y `excerpt.rendered` cuando el frontend los usa.
- Si usas ACF, el grupo de campos está expuesto en REST.
- Si el contenido usa imagen destacada, la REST API devuelve `_embed` correctamente.

## 4.3. `articulo`

Campos esperados por el adaptador:

- `title`
- `slug`
- `date`
- `content`
- `excerpt`
- `acf.category`
- `acf.read_time`
- `acf.reads`
- `acf.tags`

Checklist:

- `category`: texto visible en tarjetas y detalle.
- `read_time`: por ejemplo `9 min`.
- `reads`: número entero o string numérico.
- `tags`: array de textos o una cadena separada por comas.

Ejemplo mínimo:

```text
slug: el-cerebro-que-se-cuenta-historias
category: Psicología y cognición
read_time: 9 min
reads: 1284
tags: cognición, narrativa, sesgos
```

## 4.4. `publicacion`

Campos esperados:

- `title`
- `slug`
- `date`
- `acf.cat`
- `acf.genre`
- `acf.year`
- `acf.pages`
- `acf.publisher`
- `acf.awards`
- `acf.backcover`
- `acf.review`

Checklist:

- `cat`: una de las categorías del sitio, por ejemplo `divulgacion`.
- `genre`: género o subtipo editorial.
- `year`: año como texto o número.
- `pages`: número de páginas.
- `publisher`: editorial.
- `awards`: opcional.
- `backcover`: sinopsis o texto de contraportada.
- `review`: opcional.

Ejemplo mínimo:

```text
slug: el-espiritu-de-la-ciencia
cat: divulgacion
genre: Divulgación científica
year: 2024
pages: 312
publisher: Editorial Summa
```

## 4.5. `podcast`

Campos esperados:

- `title`
- `slug`
- `date`
- `content`
- `excerpt`
- `acf.category`
- `acf.duration`
- `acf.plays`
- `acf.excerpt`

Checklist:

- `category`: colección o serie del podcast.
- `duration`: por ejemplo `42 min`.
- `plays`: número entero o string numérico.
- `excerpt`: resumen corto del episodio.

Ejemplo mínimo:

```text
slug: que-hace-que-algo-sea-ciencia
category: El espíritu de la ciencia
duration: 42 min
plays: 3120
excerpt: Conversación sobre demarcación, método y criterios de conocimiento.
```

## 4.6. `multimedia`

Los campos son los mismos que en `podcast`.

Campos esperados:

- `title`
- `slug`
- `date`
- `content`
- `excerpt`
- `acf.category`
- `acf.duration`
- `acf.plays`
- `acf.excerpt`

Checklist:

- `category`: colección o serie visual.
- `duration`: por ejemplo `6 min`.
- `plays`: número entero o string numérico.
- `excerpt`: resumen corto.

Ejemplo mínimo:

```text
slug: el-universo-a-escala
category: La ciencia en imágenes
duration: 6 min
plays: 5430
excerpt: Una pieza visual sobre las magnitudes del cosmos.
```

## 4.7. `resena`

Campos esperados:

- `title`
- `slug`
- `date`
- `acf.source`
- `acf.date_label`
- `acf.about`
- `acf.url`

Checklist:

- `source`: nombre de la revista, medio o web.
- `date_label`: fecha humana, por ejemplo `mayo 2026`.
- `about`: obra o tema reseñado.
- `url`: enlace externo.

Ejemplo mínimo:

```text
slug: una-defensa-lucida
source: Revista de Cultura Científica
date_label: mayo 2026
about: El espíritu de la ciencia
url: https://example.com/resena
```

## 4.8. Página de ajustes del sitio

El frontend usa esta página para poblar la identidad del sitio, navegación, home, autor, Summa, footer y contacto.

Campos esperados:

- `acf.site_name`
- `acf.roles`
- `acf.tagline`
- `acf.email`
- `acf.license`
- `acf.nav_items[]`
- `acf.home_hero_eyebrow`
- `acf.home_hero_title`
- `acf.home_hero_lead`
- `acf.home_featured_title`
- `acf.home_featured_slug`
- `acf.home_image_label`
- `acf.home_news[]`
- `acf.home_stats[]`
- `acf.home_articles_eyebrow`
- `acf.home_publications_eyebrow`
- `acf.home_summa_eyebrow`
- `acf.home_summa_title`
- `acf.home_summa_lead`
- `acf.home_podcasts_eyebrow`
- `acf.home_multimedia_eyebrow`
- `acf.home_newsletter_eyebrow`
- `acf.home_newsletter_title`
- `acf.home_newsletter_lead`
- `acf.author_eyebrow`
- `acf.author_name`
- `acf.author_intro[]`
- `acf.author_stats[]`
- `acf.author_signature`
- `acf.author_portrait_label`
- `acf.author_gallery_labels[]`
- `acf.author_articles_cta`
- `acf.author_publications_cta`
- `acf.summa_eyebrow`
- `acf.summa_title`
- `acf.summa_intro`
- `acf.summa_areas[]`
- `acf.summa_resources_title`
- `acf.footer_eyebrow`
- `acf.footer_summary`
- `acf.footer_features[]`
- `acf.footer_columns[]`
- `acf.footer_subscribe_label`
- `acf.footer_email_label`
- `acf.footer_legal`
- `acf.contact_eyebrow`
- `acf.contact_title`
- `acf.contact_intro`
- `acf.contact_policy`
- `acf.policy_license` (WYSIWYG — página `/politica`)
- `acf.policy_participation` (WYSIWYG — página `/politica`)
- `acf.policy_privacy` (WYSIWYG — página `/politica`)

### 4.8.1. Checklist mínimo recomendado

Si quieres una primera prueba rápida, rellena al menos:

- `site_name`
- `roles`
- `tagline`
- `email`
- `license`
- `nav_items`
- `home_hero_title`
- `home_featured_slug`
- `home_news`
- `author_name`
- `footer_summary`
- `contact_title`

## 5. Verificación funcional

## 5.1. Probar la REST API

Desde PowerShell:

```powershell
Invoke-RestMethod "http://localhost:18100/wp-json/wp/v2/pages?slug=ajustes-del-sitio"
Invoke-RestMethod "http://localhost:18100/wp-json/wp/v2/articulo?per_page=1"
Invoke-RestMethod "http://localhost:18100/wp-json/wp/v2/publicacion?per_page=1"
Invoke-RestMethod "http://localhost:18100/wp-json/wp/v2/podcast?per_page=1"
Invoke-RestMethod "http://localhost:18100/wp-json/wp/v2/multimedia?per_page=1"
Invoke-RestMethod "http://localhost:18100/wp-json/wp/v2/resena?per_page=1"
```

Si usas el proxy de Vite, prueba también:

```powershell
Invoke-RestMethod "http://localhost:5173/wp-json/wp/v2/pages?slug=ajustes-del-sitio"
```

## 5.2. Probar el frontend

```powershell
pnpm dev
```

Revisa en el navegador:

- Que la home muestre contenido editado en WordPress.
- Que los listados tengan artículos y publicaciones reales.
- Que el detalle de una pieza abra el slug correcto.
- Que no dependas del contenido por defecto salvo como fallback.

## 5.3. Probar build

```powershell
pnpm build
```

El build debe completar sin errores de TypeScript ni de Vite.

## 5.4. Probar tests

```powershell
pnpm test
```

## 6. Despliegue de WordPress en producción (HostGator)

### 6.1. Decisión de arquitectura

No uses Docker en HostGator compartido. HostGator funciona como hosting tradicional con cPanel, `public_html`, PHP y MySQL.

WordPress vive en un subdominio aislado, `cms.luisdiegoguillen.com`, con document root propio, separado de `www.luisdiegoguillen.com` (el frontend, que no vive en HostGator: ver `DEPLOY_CLOUDFLARE.md`).

### 6.2. Datos iniciales recomendados

- Título del sitio: `Luis Diego Guillén`.
- Nombre de usuario: elegir uno propio, nunca `admin`.
- Correo electrónico: el correo real de administración del sitio.
- Contraseña: generarla al momento de crear el sitio (gestor de contraseñas), no reutilizar ninguna documentada en texto plano.

### 6.3. Preparar WordPress en HostGator

Opción A (manual): descargar WordPress, subir los archivos al document root de `cms.luisdiegoguillen.com`, crear base de datos y usuario MySQL, configurar `wp-config.php`, ejecutar la instalación web.

Opción B (instalador automático): si el plan de HostGator ofrece Softaculous, úsalo para ahorrar tiempo.

### 6.4. Requisitos de PHP

HostGator exige PHP 8.1 o superior. Selecciona PHP 8.1, 8.2 o 8.3, y verifica que las extensiones necesarias para WordPress y ACF estén activas.

### 6.5. Instalar el modelo de contenido

1. Instala el plugin **Advanced Custom Fields** (versión free).
2. Instala el plugin **Meta Box** (versión free).
3. Copia `wordpress-config/mu-plugins/site-content.php` de este repositorio a `wp-content/mu-plugins/site-content.php` en el servidor (File Manager o SFTP). No requiere activación: los mu-plugins se cargan automáticamente.
4. Verifica en `wp-admin` que los 5 CPT (`articulo`, `publicacion`, `podcast`, `multimedia`, `resena`) aparecen en el menú lateral.
5. Siembra el contenido inicial **una sola vez** (copia a WordPress lo que hasta ahora vivía en el código: página «Ajustes del sitio», las obras «El néctar de las tinieblas» y «La alquimia de la Bestia» con su portada, sus reseñas y el retrato del autor). Requiere ACF y Meta Box activos:
   1. En el repo, `node scripts/wordpress/build-seed.mjs` regenera `wordpress-config/mu-plugins/ldg-seed-data.json` desde el código (el archivo ya viene commiteado).
   2. Sube `ldg-seed.php` y `ldg-seed-data.json` al mismo directorio `wp-content/mu-plugins/`.
   3. Entra a `wp-admin` como **administrador** → **Herramientas** → **Sembrar contenido inicial** → **Sembrar contenido**. Es idempotente: no pisa campos con valor ni recrea lo que existe; repetirlo es seguro.
   4. Revisa el resultado en pantalla y **borra `ldg-seed.php` y `ldg-seed-data.json`**.
   5. Hazlo **antes** de desplegar el frontend que lee `social_*` y `author_portrait`: la siembra rellena las redes del pie; sin ella, una página de ajustes existente pero sin esos campos las ocultaría.
   6. `year` y `pages` de las obras quedan vacíos a propósito (los completa el cliente). Al editar esas obras, ACF los pedirá porque son campos obligatorios.

### 6.6. Seguridad

- HTTPS activo (certificado del hosting o Let's Encrypt vía cPanel).
- 2FA o rate limiting de login (por ejemplo Wordfence o Limit Login Attempts Reloaded).
- XML-RPC deshabilitado si no se necesita.
- Usuario `Editor` para el cliente; usuario `Administrator` separado, reservado para mantenimiento técnico.

### 6.7. Checklist de producción antes de dar acceso al cliente

- `https://cms.luisdiegoguillen.com/wp-admin` permite iniciar sesión por HTTPS.
- Los 5 CPT responden en `https://cms.luisdiegoguillen.com/wp-json/wp/v2/<cpt>`.
- Las obras `publicacion` devuelven su imagen destacada en `_embedded["wp:featuredmedia"]`.
- La página `ajustes-del-sitio` existe y devuelve sus campos `acf.*` (comandos de la sección 5.1 de esta guía, cambiando `localhost:18100` por `cms.luisdiegoguillen.com`).
- No hay URLs de `localhost` en ninguna respuesta.

## 7. Referencias rápidas del repo

- Selector de CMS: `src/cms/index.ts`
- Adaptador WordPress: `src/cms/adapters/wordpress.ts`
- Tipos ACF: `src/cms/adapters/wordpress.types.ts`
- Mapeadores: `src/cms/adapters/wordpress.mappers.ts`
- Mu-plugin del modelo de contenido: `wordpress-config/mu-plugins/site-content.php`
- Stack local de WordPress: `docker-compose.wordpress.yml`
- Variables de WordPress local: `.env.wordpress.example`
- Despliegue del frontend: `DEPLOY_CLOUDFLARE.md`
