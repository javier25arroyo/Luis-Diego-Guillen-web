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

El frontend del repo tiene un proxy de desarrollo hacia `http://localhost:18000` en `vite.config.ts`, pero el compose local expone WordPress en `18100`.

Tienes dos opciones:

1. Cambiar `WORDPRESS_PROJECT_PORT=18000` en `/.env.wordpress`.
2. Cambiar el `target` del proxy en `vite.config.ts` a `http://localhost:18100`.

Si no alineas eso, el frontend parecerá “no conectado” aunque el CMS esté funcionando.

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
- `acf.footer_integrity`
- `acf.contact_eyebrow`
- `acf.contact_title`
- `acf.contact_intro`
- `acf.contact_policy`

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

## 6. Guía de producción en HostGator

## 6.1. Decisión de arquitectura

No uses Docker en HostGator compartido. HostGator funciona como hosting tradicional con cPanel, `public_html`, PHP y MySQL.

La opción más limpia es:

- Frontend estático en el dominio principal.
- WordPress en un subdominio, por ejemplo `cms.tudominio.com`.

Ventaja:

- El frontend puede apuntar a `https://cms.tudominio.com/wp-json/wp/v2`.
- Evitas mezclar el build de React con la instalación de WordPress.

Alternativa:

- WordPress en un subdirectorio del mismo dominio, por ejemplo `https://tudominio.com/cms`.

## 6.2. Datos iniciales recomendados

Usa estos datos al crear el sitio WordPress por primera vez:

- Título del sitio: `Luis Diego Guillén`
- Nombre de usuario: `javier25arojas`
- Correo electrónico: `javier25arojas@gmail.com`
- Contraseña fuerte inicial: `R7!vQ2#nL9@pT4$xM6`

Notas:

- No uses `admin` como usuario.
- Cambia la contraseña después del primer inicio de sesión si vas a delegar el acceso.
- Si el correo `javier25arojas@gmail.com` es el correo real de administración, debe quedar como correo principal del sitio y también en WordPress para notificaciones.

## 6.3. Preparar WordPress en HostGator

### Opción A: instalación manual

HostGator documenta instalación manual de WordPress con estos pasos:

1. Descargar WordPress.
2. Subir los archivos.
3. Crear base de datos y usuario MySQL.
4. Configurar `wp-config.php`.
5. Ejecutar la instalación web.

Comandos no aplican aquí; esto se hace desde cPanel y el navegador.

### Opción B: instalador automático

Si tu plan de HostGator ofrece Softaculous o instalación rápida, úsalo para ahorrar tiempo.

## 6.4. Requisitos de PHP

HostGator indica que su hosting compartido requiere al menos PHP 8.1.

Antes de publicar:

- Selecciona PHP 8.1, 8.2 o 8.3 si tu instalación lo soporta.
- Verifica extensiones necesarias para WordPress y ACF.

## 6.5. Subir el frontend compilado

### 6.5.1. Generar el build local

```powershell
pnpm install
pnpm build
```

El resultado queda en `dist/`.

### 6.5.2. Subir a HostGator

Usa File Manager o FTP/SFTP y sube el contenido de `dist/` a:

- `public_html/` si es el dominio principal.
- La carpeta document root del subdominio si no es dominio principal.

HostGator documenta que el contenido público del dominio principal va en `public_html`.

### 6.5.3. Rewrites para React Router

Como el sitio usa rutas cliente como `/articulos/:slug`, necesitas un `.htaccess` en la raíz del frontend publicado:

```apacheconf
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

Sin esto, al refrescar una ruta interna HostGator devolverá 404.

## 6.6. Configurar el frontend para producción

En producción no uses el proxy de Vite. Debes compilar con la URL real del CMS.

### Si WordPress está en un subdominio

```env
VITE_CMS=wordpress
VITE_WORDPRESS_API_URL=https://cms.tudominio.com/wp-json/wp/v2
```

### Si WordPress y frontend comparten el mismo origen

```env
VITE_CMS=wordpress
VITE_WORDPRESS_API_URL=/wp-json/wp/v2
```

Esto solo funciona si el navegador realmente ve WordPress en el mismo dominio desde donde sirve el frontend.

## 6.7. Paso a paso de producción

1. Instala WordPress en HostGator.
2. Crea el usuario administrador.
3. Crea los CPT necesarios.
4. Instala y configura ACF.
5. Crea el grupo de campos para la página de ajustes del sitio.
6. Publica la página con slug `ajustes-del-sitio` o uno de los slugs alternativos soportados.
7. Crea al menos un contenido de cada CPT.
8. Exporta o define las variables de entorno de producción para el frontend.
9. Ejecuta `pnpm build`.
10. Sube `dist/` a `public_html`.
11. Añade el `.htaccess` para las rutas SPA.
12. Activa SSL.
13. Verifica navegación, detalle de contenido y llamadas REST.

## 6.8. Checklist de producción antes de abrir el sitio

- `https://tudominio.com` carga sin errores.
- `https://cms.tudominio.com/wp-json/wp/v2/...` responde con JSON.
- `site-settings` o `ajustes-del-sitio` devuelve la página de configuración.
- Los CPT devuelven contenido publicado.
- Las rutas internas del frontend funcionan al refrescar.
- SSL está activo en el frontend y en WordPress.
- No hay URLs de desarrollo como `localhost` en el build publicado.

## 7. Referencias rápidas del repo

- Selector de CMS: `src/content/index.ts`
- Adaptador WordPress: `src/content/adapters/wordpress.ts`
- Tipos ACF: `src/content/adapters/wordpress.types.ts`
- Mapeadores: `src/content/adapters/wordpress.mappers.ts`
- Proxy de Vite: `vite.config.ts`
- Stack local de WordPress: `docker-compose.wordpress.yml`
- Variables de WordPress local: `.env.wordpress.example`
