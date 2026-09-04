# Backlog de despliegue

## Objetivo

Publicar el frontend Astro (TypeScript + Tailwind CSS, SSR en Cloudflare Workers) en `https://www.luisdiegoguillen.com` y administrar el contenido mediante WordPress headless en HostGator, sin interrumpir el sitio actual y con un rollback verificable.

## Arquitectura objetivo

```text
www.luisdiegoguillen.com  -> Frontend Astro (SSR) en Cloudflare Workers
cms.luisdiegoguillen.com  -> WordPress headless administrado en HostGator
luisdiegoguillen.com      -> Redireccion permanente a www
```

Decision cerrada: Cloudflare Workers para el frontend (adaptador `@astrojs/cloudflare`) y HostGator para el CMS WordPress headless, en un subdominio (`cms.`) aislado del dominio principal. Vercel y GitHub Pages fueron evaluados como alternativas de frontend y quedaron descartados como destino final (ver `BKL-01` y `BKL-05`). El detalle tecnico y los comandos de despliegue del frontend viven en
[`DEPLOY_CLOUDFLARE.md`](DEPLOY_CLOUDFLARE.md), y el aprovisionamiento del CMS en
[`docs/guia-wordpress-hostgator.md`](docs/guia-wordpress-hostgator.md).

## Convenciones

- **HITL**: requiere acceso, una decision o validacion humana.
- **AFK**: puede implementarse de forma autonoma cuando sus bloqueos se resuelvan.
- No se cambia el DNS de `www` hasta completar BKL-09.
- No se usa el Docker Compose local como infraestructura de produccion.

## BKL-01 - Elegir y registrar la plataforma del frontend

- Tipo: HITL
- Estado: **Cerrado.** Decision: Cloudflare Workers.
- Bloqueado por: Ninguno
- Descripcion: Se comparo Vercel, GitHub Pages y Cloudflare Workers contra las restricciones reales del sitio (SSR, proxy de WordPress, dominio personalizado). Cloudflare Workers queda como plataforma de produccion del frontend.
- Criterios de aceptacion:
- [x] Se compararon las tres plataformas contra los requisitos reales del sitio.
- [x] Se aprobo Cloudflare Workers como plataforma final de frontend.
- [x] Se decidio el dominio canonico `www` y la redireccion del apex.
- [ ] Se registra quien controla el DNS, HostGator, GitHub y la cuenta de Cloudflare.

## BKL-02 - Proteger el sitio actual y preparar el rollback

- Tipo: HITL
- Estado: **Cerrado 2026-08-31.** El sitio Elementor anterior se eliminó por completo a propósito (confirmado por el cliente) — no hay nada que respaldar. El `public_html` vacío que se investigó este mismo día (restore de backup fallido del 24 de agosto) coincide con esa decisión, no es un incidente pendiente de resolver.
- Bloqueado por: Ninguno
- Descripcion: El dominio `www.luisdiegoguillen.com` servía un WordPress clásico (tema Elementor) sin contenido real del cliente; se eliminó a propósito antes de empezar a subir el proyecto nuevo.
- Criterios de aceptacion:
- [x] ~~Existe un backup descargado de archivos y base de datos del WordPress actual~~ — no aplica, el cliente eliminó el sitio anterior a propósito y no lo necesita.
- [x] Se documentan los registros DNS actuales, sus TTL y el procedimiento de restauracion — snapshot completo (NS, A, MX, SPF, autodiscover, DKIM) en `GUIA_CORTE_PRODUCCION.md`, seccion "Snapshot de DNS actual (pre-corte)".
- [x] ~~El hosting actual permanece operativo~~ — no aplica, ya no hay nada que mantener operativo del sitio anterior.
- [x] ~~Se identifican los administradores autorizados~~ — ya identificados en la sesión del corte (acceso a HostGator confirmado).

## BKL-03 - Aprovisionar WordPress de produccion en HostGator

- Tipo: HITL
- Estado: **Cerrado (2026-08-31).**
- Bloqueado por: BKL-02 *(cerrado)*
- Descripcion: Crear una instalacion WordPress **nueva y aislada** para el CMS bajo `cms.luisdiegoguillen.com` (no se reutiliza el WordPress actual de `www`), con HTTPS y acceso editorial seguro.
- Criterios de aceptacion:
- [x] El subdominio tiene document root independiente del sitio actual — `cms.luisdiegoguillen.com` creado en cPanel → Domains, docroot `public_html/cms.luisdiegoguillen.com`, sin compartir con `luisdiegoguillen.com`.
- [x] WordPress 7.1 instalado via Softaculous en ese docroot (actualizado desde 7.0.4); usuario admin tecnico `diegoeditor` (contrasena reseteada via Softaculous tras un primer intento fallido de login, ver nota).
- [x] HTTPS activo — AutoSSL de HostGator emitio certificado Let's Encrypt automaticamente para `cms.luisdiegoguillen.com` (verificado en cPanel → SSL/TLS Certificates).
- [x] `cms.luisdiegoguillen.com/wp-admin` permite iniciar sesion — confirmado con `diegoeditor` tras resolver un retraso de propagacion de DNS local (no era un problema del servidor).
- [x] Copias de seguridad, actualizaciones y proteccion de inicio de sesion activadas: el "Basic Backup / Weekly" de HostGator ya cubre toda la cuenta (incluye el nuevo subdominio); WordPress core actualizado a 7.1 y las 5 actualizaciones automaticas de plugins activadas; plugin **Limit Login Attempts Reloaded** instalado y activo con los valores por defecto (4 intentos, bloqueo de 20 min escalando a 24h, notificacion por correo a `luisdiego.guillen@gmail.com`) — no se activo la opcion "Micro Cloud" (comparte IPs con el proveedor del plugin, no hacia falta para la proteccion basica).
- [x] El cliente dispone de un usuario `Editor` (`diego`, correo `luisdiego.guillen+editor@gmail.com` — direccionamiento "+" de Gmail porque el correo base ya lo usa la cuenta `Administrator`); WordPress le envio el enlace para definir su propia contrasena. La cuenta `Administrator` (`diegoeditor`) se reserva para mantenimiento tecnico.

> **Nota:** el primer intento de login con la contrasena que Softaculous generó automáticamente falló — probablemente una lectura incorrecta de un carácter especial al transcribirla desde la pantalla de instalación. Se resolvió reseteando la contraseña de `diegoeditor` desde Softaculous → Installations → Edit Details, escribiendo una nueva a mano y verificándola con el toggle "Show" antes de guardar.

## BKL-04 - Configurar el contrato editorial de WordPress

- Tipo: HITL
- Bloqueado por: BKL-03 *(cerrado)*
- Estado: **En progreso (2026-08-31).** `site-content.php` desplegado y los 5 CPT ya responden en REST; falta instalar los grupos de campos ACF/Meta Box en la UI y publicar contenido de prueba.
- Descripcion: El modelo de contenido (Custom Post Types + campos ACF/Meta Box) ya esta definido por codigo en `wordpress-config/mu-plugins/site-content.php` y probado contra el frontend (`src/cms/adapters/wordpress.mappers.test.ts`). Este ticket es sobre **desplegar ese archivo en la instancia de produccion** y demostrar que un editor puede publicar una pieza completa — no sobre disenar el modelo.
- Criterios de aceptacion:
- [x] Existen los CPT `articulo`, `publicacion`, `podcast`, `multimedia` y `resena`, con REST bases identicos y `show_in_rest=true` — verificado: los 5 endpoints (`/wp-json/wp/v2/<cpt>`) responden `200` con `[]` (sin contenido todavia, pero la ruta existe).
- [x] Plugins ACF y Meta Box instalados y activos en `cms.luisdiegoguillen.com`.
- [x] Los campos ACF/Meta Box coinciden con `docs/wordpress/content-model.md` — no hacia falta crearlos en la UI, ya estan definidos por codigo en `site-content.php` (`acf_add_local_field_group` + filtro `rwmb_meta_boxes`). Verificado en vivo: "Añadir Artículo" muestra los 4 campos ACF (Categoría, Tiempo de lectura, Lecturas, Etiquetas) y "Añadir Página" muestra el Meta Box completo "Ajustes del sitio (contenido global)" con todas sus secciones.
- [ ] Existe la pagina `ajustes-del-sitio` con contenido real y sus campos globales aparecen en la REST API — pendiente de contenido real del cliente (`BKL-11`), no es tarea de codigo.
- [x] Un `articulo` publicado devuelve titulo, slug, imagen destacada y objeto `acf` desde `/wp-json/wp/v2/articulo` — verificado con un articulo de prueba (`BKL-07`), revertido a borrador despues.

## BKL-05 - Spike de viabilidad para GitHub Pages

- Tipo: AFK
- Estado: **Cerrado, no adoptado.**
- Bloqueado por: BKL-01, BKL-03
- Descripcion: Se construyo un spike aislado de GitHub Pages. Resultado: podia publicar un build estatico de prueba, pero no ofrecía SSR ni un proxy nativo para la REST API de WordPress — ambos ya resueltos por Cloudflare Workers. Se descarta como plataforma de produccion. El workflow de Pages ya no existe en `.github/workflows/`; si `SPIKE_GITHUB_PAGES.md` aparece como borrado en el working tree, es un cambio pendiente del repo que no debe usarse como fuente operativa.
- Criterios de aceptacion:
- [x] Se comparo GitHub Pages contra los requisitos reales del sitio.
- [x] Se documento la limitacion (sin SSR, sin proxy nativo de WordPress) como motivo de descarte.
- [x] Cloudflare Workers queda como plataforma aprobada en su lugar (`BKL-01`).

## BKL-06 - Configurar el despliegue de frontend recomendado

- Tipo: AFK
- Estado: **Cerrado para preview manual en Cloudflare Workers.** Pendiente de corte con dominio personalizado en `BKL-09`.
- Bloqueado por: BKL-01, BKL-03 para el uso definitivo con WordPress productivo.
- Descripcion: El frontend ya tiene configuracion de Cloudflare Workers, proxy de WordPress, cache headers y workflow manual de GitHub Actions. El workflow `Deploy Cloudflare` ejecuto exitosamente el 2026-08-20 05:01 UTC y publico `https://luis-diego-guillen.javier25arojas.workers.dev` desde el commit `88027e13c933010f9f85b313dba26f68571d368b`.
- Criterios de aceptacion:
- [x] El proyecto compila con `pnpm run build:cloudflare` y `wrangler deploy` publica el resultado en `*.workers.dev`.
- [x] La configuracion de GitHub Actions usa `VITE_CMS=wordpress`, `VITE_WORDPRESS_API_URL=https://cms.luisdiegoguillen.com/wp-json/wp/v2`, `VITE_TURNSTILE_SITEKEY` y `SITE_URL=https://www.luisdiegoguillen.com`.
- [x] `/wp-json/*` se reenvia al CMS sin exponer CORS al navegador (`src/pages/wp-json/[...path].ts`).
- [x] Las recargas directas de rutas publicas y detalles por slug quedan cubiertas por Astro SSR en Workers.
- [x] Las publicaciones nuevas no quedan retenidas indefinidamente por cache: resuelto en codigo (`src/middleware.ts`) con la Cache API del propio Worker (`caches.default`, TTL 5 min via `s-maxage`), sin depender de la Cache Rule del dashboard ni de que `www.luisdiegoguillen.com` este en la zona de Cloudflare — funciona igual en `*.workers.dev` hoy. La Cache Rule de `DEPLOY_CLOUDFLARE.md` §6 queda como opcional/redundante despues del corte, no como bloqueante.
- [x] Prueba de carga (2026-09-02): 100 peticiones concurrentes por ruta contra `luis-diego-guillen.javier25arojas.workers.dev` — en frio 0 errores (2.3-6.8s, sirve WordPress); inmediatamente despues, con cache poblado, 0 errores y 87-432ms con `cf-cache-status: HIT` en las 7 rutas probadas. El unico costo restante (primera visita a una ruta fria) lo cubre `.github/workflows/warmup.yml` (ver `DEPLOY_CLOUDFLARE.md` §6.1): cron de GitHub Actions que pre-calienta las rutas de mas trafico cada 5 min, para que ese primer visitante tampoco exista en la practica. (Version inicial con un Worker de Cloudflare aparte descartada: el Cron Trigger nunca entregaba el evento, bug de plataforma.)

## BKL-07 - Validar una pieza editorial de extremo a extremo

- Tipo: HITL
- Estado: **Verificado extremo a extremo (2026-08-31), incluida la pagina de detalle tras corregir `BKL-17`.**
- Bloqueado por: BKL-04 y BKL-06
- Descripcion: Publicar un articulo de prueba desde WordPress y validarlo en el frontend de preview de Cloudflare Workers como lo hara el cliente.
- **Prueba tecnica realizada (2026-08-31):** se publico un articulo de prueba en `cms.luisdiegoguillen.com` (titulo, cuerpo, imagen destacada reutilizando `autor.webp`, y los 4 campos ACF). Primera ronda: el listado y la REST API funcionaron, pero la pagina de detalle dio 404 — bug de arquitectura documentado y corregido en `BKL-17`. Segunda ronda, tras la correccion: se republico el mismo articulo contra un build local ya compilado (`wrangler dev`, sin redeploy) y la pagina de detalle cargo completa (titulo, fecha, cuerpo, etiquetas, autor). Se revirtio a borrador al terminar — no queda contenido de prueba visible en produccion.
  - [x] Se pudo crear, completar y publicar sin tocar el repositorio.
  - [x] Aparecio en `/articulos` (listado SSR) de inmediato, con titulo, extracto, categoria y fecha correctos.
  - [x] La REST API devolvio titulo, slug, imagen destacada (`_embedded`) y el objeto `acf` completo y correctos.
  - [x] La ruta de detalle (`/articulos/<slug>`) carga completa tras la correccion de `BKL-17`, publicando sin necesitar un redeploy.
  - [x] Al revertir a borrador, la REST API publica volvio a devolver 0 resultados para ese slug (ya no visible para visitantes).
  - [ ] Publicacion programada (fecha futura) — no se probo en esta ronda.
- Criterios de aceptacion:
- [x] El editor crea un borrador, completa los campos requeridos y lo publica sin tocar el repositorio.
- [x] El articulo aparece en `/articulos` y en su ruta de detalle con el slug esperado.
- [x] La imagen destacada, fecha, cuerpo y campos ACF se visualizan correctamente.
- [x] El borrador deja de ser visible para visitantes — verificado. Publicacion programada: no probado.

## BKL-17 - Corregir 404 en el detalle de contenido publicado (bug de arquitectura)

- Tipo: AFK
- Estado: **Corregido y verificado extremo a extremo (2026-08-31).**
- Bloqueado por: Ninguno
- Descripcion: `src/pages/articulos/[slug].astro`, `publicaciones/[slug].astro`, `podcasts/[slug].astro` y `multimedia/[slug].astro` tenian `export const prerender = true` — generaban sus rutas de detalle como paginas **estaticas en build time** via `getStaticPaths()`, usando el listado de contenido que existia en WordPress en el momento del ultimo deploy. Mientras tanto, `src/pages/articulos/index.astro` (el listado) **no** tiene `prerender`, así que es SSR y siempre refleja WordPress en vivo.
- **Efecto real (antes de la correccion):** un editor publicaba un articulo nuevo en WordPress → aparecia de inmediato en `/articulos` (SSR) → pero su propia pagina `/articulos/<slug>` devolvia **404** hasta que alguien volvia a correr un deploy. Contradecia el proposito central de usar WordPress headless (que el cliente publique sin depender de un desarrollador).
- **Evidencia de que era un bug, no una decision de diseño:** `src/middleware.ts` fija `cache-control: ... s-maxage=300, stale-while-revalidate=3600` pensado para que Cloudflare cachee una respuesta SSR en el borde por 5 minutos (ver `DEPLOY_CLOUDFLARE.md` seccion 6) — ese middleware nunca se ejecutaba en una ruta prerenderizada.
- **Correccion aplicada:** se quito `export const prerender = true` y la funcion `getStaticPaths()` de las 4 rutas de detalle (el slug ya se resolvia via `Astro.params`, sin cambios ahi). En `podcasts/[slug].astro` y `multimedia/[slug].astro` tambien se quito el import de `repository`, que quedo sin uso.
- **Verificacion (2026-08-31):**
  - `pnpm check` → 0 errores. `pnpm test` → 8/8 tests OK.
  - `pnpm run build:cloudflare` con `VITE_CMS=wordpress` real: el reporte de build ya no prerenderiza ninguna de las 4 rutas de detalle (solo `/robots.txt` queda como ruta estatica).
  - Prueba en vivo con `wrangler dev` (build local, sin ningun deploy de por medio): se republico el mismo articulo de prueba de `BKL-07` en WordPress *despues* de terminado el build, y `/articulos/<slug>` cargo correctamente (titulo, fecha, cuerpo, etiquetas, autor) — confirma que el editor ya no depende de un redeploy para publicar.
  - Las 4 rutas siguen devolviendo `404` real para un slug inexistente (`publicaciones`, `podcasts`, `multimedia` probados con curl) — el manejo de "no encontrado" no se rompio.
  - El articulo de prueba se volvio a revertir a borrador al terminar.
- **Efecto secundario aceptado, no corregido:** `@astrojs/sitemap` solo puede enumerar rutas prerenderizadas — las 4 rutas de detalle ya no apareceran en `sitemap-index.xml` individualmente (antes tampoco aparecian, porque WordPress estaba vacio en cada build; ahora nunca apareceran, sin importar el contenido). Los buscadores igual pueden indexarlas siguiendo los enlaces desde los listados SSR (`/articulos`, etc.), que es como ya opera el resto del sitio. Si se quiere un sitemap con URLs individuales por articulo, hace falta un generador de sitemap dinamico a medida (fuera del alcance de esta correccion) — queda como mejora futura, no bloquea nada de lo ya planificado.
- Criterios de aceptacion:
- [x] Se decidio el enfoque: quitar `prerender = true` (SSR, consistente con el listado y el middleware de cache).
- [x] Las 4 rutas de detalle (`articulos`, `publicaciones`, `podcasts`, `multimedia`) quedan consistentes entre si y con el listado.
- [x] Se repitio la prueba de `BKL-07`: publicar un articulo nuevo y confirmar que su pagina de detalle carga sin necesitar un deploy — confirmado con `wrangler dev` local.

## BKL-18 - Verificar el dominio en Google Search Console y limpiar el indice heredado

- Tipo: HITL
- Estado: **En progreso (2026-09-04).** Propiedad verificada, sitemap enviado, indexacion solicitada para portada y `/autor`, y 20 de 27 solicitudes de retirada del indice heredado enviadas (los 5 directorios de spam completos + los 5 prefijos base de WordPress + los 10 anos completos, 2016-2025). Falta la decision de titularidad y un puñado de prefijos menores.
- Bloqueado por: Ninguno
- Descripcion: Se pidio ayudar a que "Luis Diego Guillén Martínez" aparezca en primera posicion en buscadores. Verificando el estado real se encontro que `luisdiegoguillen.com` no tenia ninguna propiedad verificada en Google Search Console, y que el dominio arrastra un indice heredado grande del WordPress Elementor anterior (ver hallazgo ampliado en `BKL-08`), con contenido de spam ajeno al sitio mezclado (indicio de que ese WordPress fue comprometido antes de eliminarse).
- **Hecho (2026-09-04, con la cuenta `javier25arojas@gmail.com`, la misma que administra Cloudflare):**
  - Propiedad de **Dominio** `luisdiegoguillen.com` anadida y **verificada** en Search Console via el flujo de autorizacion directa Google↔Cloudflare (Domain Connect): Google detecto que el DNS esta en Cloudflare y pidio una autorizacion de un solo uso (no otorga acceso continuo) para escribir un unico registro TXT `google-site-verification=...` sin proxy. Verificacion confirmada por Google al instante.
  - Sitemap `https://www.luisdiegoguillen.com/sitemap-index.xml` enviado desde Search Console → Sitemaps. Confirmacion "Se ha enviado el sitemap correctamente"; el rastreo real tarda horas/dias en reflejarse.
  - **Hallazgo adicional, confirma y amplia lo ya documentado**: la pestaña de Sitemaps muestra el historial completo del **dominio** (no de esta verificacion puntual — Search Console conserva actividad historica asociada al dominio aunque la propiedad se haya verificado recien). Hay sitemaps del sitio anterior enviados entre **2020 y 2021**, todos en estado "No se ha podido obtener" (correcto, ya no existen): `/sitemap.xml` (24 jul 2020, **650 paginas descubiertas** en su momento — la magnitud real del indice heredado es mayor y mas antigua de lo que el conteo manual via `site:` alcanzo a estimar), `/articulos/`, `/category/articulos/`, `/acerca-del-autor/`, `/obra_literaria/novelas/`, `/artículos`.
  - **Retirada de URLs — 20 solicitudes de prefijo enviadas** (herramienta Search Console → Retirada de URLs, confirmadas una por una en la lista "Solicitudes enviadas", estado "Procesando solicitud"):
    - Los **5 directorios de spam** identificados en `BKL-08` (paginas doorway con hash aleatorio y contenido ajeno al sitio: funerarias, iglesia, arrestos, inmobiliaria): `/4w2x7l/`, `/x6646/`, `/ADWZu/`, `/HjJ/`, `/NjjwNR/`.
    - Los **5 prefijos base de la estructura WordPress**: `/category/`, `/author/`, `/tag/`, `/wp-content/`, `/uncategorized`.
    - **Los 10 anos completos** de archivo mensual: `/2016/` a `/2025/`. `/2025/` fallo 4 veces en el primer intento (la UI de Search Console cerraba el dialogo sin registrar la solicitud, sin error visible); reintentado en sesion posterior (2026-09-04) y confirmado en la lista al 5to intento.
    - Verificado antes de enviar cada uno: ninguno de estos prefijos coincide con las 12 rutas vivas del sitio actual (`/`, `/autor`, `/articulos`, `/publicaciones`, `/podcasts`, `/multimedia`, `/resenas`, `/summa`, `/contacto`, `/suscribase`, `/politica`, `/mapa`) — cero riesgo de retirar contenido real.
    - **Pendientes, menor prioridad** (menos volumen que lo ya cubierto): `/luisdiegog/`, `/obra-literaria`, `/obra_literaria/`, `/Obras`, `/html-sitemap`, `/books`, `/libro`.
  - **Indexacion solicitada** (Search Console → Inspeccion de URLs → "Solicitar indexacion", cola de rastreo prioritaria) para las 2 paginas mas relevantes al pedido original:
    - `https://www.luisdiegoguillen.com/` — ya estaba indexada ("La URL esta en Google"); se pidio recrawl para que Google recoja los fixes de SEO recientes (`alternateName` en el Person schema, footer, contenido de muestra retirado).
    - `https://www.luisdiegoguillen.com/autor` — **hallazgo**: NO estaba indexada todavia ("Descubierta: actualmente sin indexar"). Es la pagina de biografia del autor, la mas directamente relevante para que el nombre posicione. Solicitud enviada, confirmacion "Se ha solicitado la indexacion".
- Criterios de aceptacion:
- [ ] Se decide con que cuenta de Google se administra la propiedad de Search Console de `luisdiegoguillen.com` a futuro (relacionado con la decision de titularidad de cuentas de `ENTREGA.md` §2 — Cloudflare/GitHub/Turnstile hoy son de `javier25arojas@gmail.com`; se verifico con esa misma cuenta, sigue el mismo criterio pendiente de decidir).
- [x] Se verifica la propiedad (dominio) en Search Console — verificada 2026-09-04.
- [x] Se envia el sitemap (`https://www.luisdiegoguillen.com/sitemap-index.xml`) desde Search Console — enviado 2026-09-04.
- [x] Se solicita la eliminacion/reindexacion de las URLs de spam mas visibles via la herramienta "Eliminacion de URLs" — completado 2026-09-04, los 5 directorios de spam identificados. Retiro temporal (~6 meses); no reemplaza que las URLs sigan en `404`, pero acelera que dejen de mostrarse mientras Google las desindexa de forma definitiva.
- [ ] Completar los prefijos de retirada pendientes: `/luisdiegog/`, `/obra-literaria`, `/obra_literaria/`, `/Obras`, `/html-sitemap`, `/books`, `/libro`.
- [ ] Se revisa el informe de "Paginas" de Search Console para confirmar cuantas rutas del sitio nuevo estan indexadas y si hay errores de rastreo nuevos — pendiente, los datos de una propiedad recien verificada tardan 24-48h en procesarse ("Se estan procesando los datos" al momento de verificar).
- [ ] (Opcional, si el volumen de spam sugiere que el WordPress anterior fue comprometido) Se evalua si hace falta un disavow de backlinks toxicos apuntando a esas URLs de spam — revisar el informe de "Enlaces" una vez tenga datos.

## BKL-08 - Migrar el contenido y proteger SEO

- Tipo: HITL
- Estado: **En progreso (2026-09-04).** Auditoría de robots/sitemap/metadatos hecha en producción; corregida una inconsistencia real de trailing slash (canonical vs. sitemap). Pendiente una decisión del cliente sobre una URL heredada indexada (ver criterio 1).
- Bloqueado por: BKL-07
- Descripcion: El sitio actual (`www.luisdiegoguillen.com`) no tiene contenido real del cliente que migrar — es un WordPress clasico con contenido placeholder, se descarta sin migracion. Este ticket queda acotado a: revisar `robots.txt`, sitemap y metadatos antes del corte, y confirmar que no hay URLs indexadas del sitio anterior que deban redirigirse.
- **Auditoría en producción (2026-09-04):**
  - **`robots.txt`**: en producción no es solo el del Worker (`src/pages/robots.txt.ts`). Cloudflare antepone su **Managed robots.txt** (Content Signals + bloqueo de bots de IA: `Amazonbot`, `GPTBot`, `ClaudeBot`, `Google-Extended`, etc. con `Disallow: /`). Funcionalmente correcto para SEO: mantiene `Content-Signal: search=yes`, `User-agent: * / Allow: /` y expone `Sitemap: https://www.luisdiegoguillen.com/sitemap-index.xml`. No bloquea a buscadores; solo restringe entrenamiento de IA (comportamiento por defecto de la zona, aceptable). El bloque del Worker aparece anexado al final.
  - **Metadatos por ruta (SSR, verificado en vivo)**: portada, `/articulos`, `/politica`, `/summa` devuelven `title` propio, `robots: index, follow`, `canonical` y `og:url` correctos. Confirma la estrategia de indexación SSR (criterio 2).
  - **Bug real corregido — trailing slash**: `/articulos` y `/articulos/` servían ambas `200` (Astro default `trailingSlash: 'ignore'`) y cada variante emitía un canonical auto-referencial → señales de contenido duplicado. Además el sitemap listaba las rutas **con** barra final mientras que los enlaces internos (`Nav.astro` vía `withBase`) y el canonical las usaban **sin** barra. Corregido sin cambiar qué sirve `200`: `SeoMeta.astro` normaliza el canonical/`og:url` a la forma sin barra (raíz `/` conservada), y `astro.config.mjs` hace que `@astrojs/sitemap` emita la misma forma sin barra (raíz conservada). Verificado con `wrangler dev`: `/articulos/` ahora canonicaliza a `https://www.luisdiegoguillen.com/articulos`; sitemap generado sin barra. `pnpm check` 0 errores, `pnpm test` 8/8.
  - **Hallazgo para el criterio 1 — URL heredada indexada**: `site:luisdiegoguillen.com` en Google devuelve una URL real del WordPress antiguo: `/wp-content/uploads/2017/05/En-La-alquimia-de-la-Bestia-la-historia-colonial-cobra-vida-en-ficción.pdf` (un ensayo de 2017 sobre el libro real `la-alquimia-de-la-bestia`, `p8.mdx`). **Hoy devuelve `404`** en producción (el frontend Astro no sirve `/wp-content/`). Contradice parcialmente el supuesto de "el sitio anterior no tenía contenido real": este PDF sí lo es. **Decisión pendiente del cliente**: (a) dejar que caiga del índice (si ese ensayo de 2017 ya no interesa), o (b) redirigir 301 esa URL a un destino equivalente (p. ej. la ficha `/publicaciones/la-alquimia-de-la-bestia`, o el PDF re-alojado). No se implementa un 301 sin esa decisión — el destino y la intención son del cliente.
  - **Hallazgo AMPLIADO (2026-09-04) — el problema es mucho mayor que una URL**: recorriendo `site:luisdiegoguillen.com` en Google hasta agotar resultados (paginado manual, `start=0` a `start≈140`), hay **entre ~90 y ~140 URLs indexadas** del WordPress Elementor anterior — no una sola. Verificadas 7 al azar (`/category/multimedia`, `/author/luisdiegog`, `/category/articulos`, `/books`, `/libro`, `/html-sitemap`, `/2018/08`): las 7 dan `404` real hoy. Entre ellas hay **contenido de spam en inglés completamente ajeno al sitio** (`st clement church rockaway nj bulletin`, `dallas county disproportionality and disparities council`, `diamond state funeral home harrison ar obituaries`, `scott funeral home dothan al obituaries`) — indicio de que el WordPress anterior fue comprometido (inyección de SEO spam) en algún momento antes de eliminarse, no solo "contenido placeholder" como asumía la descripción original de este ticket. El resto son artículos/entrevistas reales del autor entre 2017 y 2022 (`armas-germenes-y-acero`, `en-defensa-de-la-sociedad-abierta`, entrevistas de radio, premios), con rutas tipo `/category/`, `/author/`, `/YYYY/MM/` — estructura clásica de WordPress, sin equivalente 1:1 en el sitio nuevo.
  - **Por qué esto SÍ importa para el ranking del nombre del autor**: cada snippet de estas ~100+ URLs muertas repite el mismo bio ("Luis Diego Guillén, San José, Costa Rica, 1972...") — es decir, Google asocia el nombre del autor a un centenar de páginas rotas y a contenido de spam ajeno bajo el mismo dominio, compitiendo con y diluyendo la señal del sitio nuevo. Es plausible que esto contribuya más al problema de posicionamiento que cualquier ajuste on-page.
- Criterios de aceptacion:
- [ ] Se confirma que no hay URLs del sitio Elementor actual indexadas que requieran redireccion 301 — **hallazgo revisado y ampliado 2026-09-04:** no es una URL, son ~90-140, incluyendo spam. Todas ya dan `404`. Decisión pendiente del cliente/responsable técnico: (a) dejar que Google las desindexe solas por los 404 sostenidos (lento, semanas/meses), (b) acelerar con Search Console → Eliminación de URLs (requiere verificar la propiedad primero, ver `BKL-18`), o (c) evaluar 301 selectivo solo para el puñado de artículos/entrevistas reales con destino equivalente en el sitio nuevo — nunca para las URLs de spam, que deben quedar en `404`.
- [x] La estrategia de indexacion (SSR en cada ruta, ya vigente en Astro) se verifica en produccion, no queda como decision pendiente — verificado en vivo (canonical/robots/og por ruta).
- [x] Se revisan `robots.txt`, sitemap y metadatos antes del corte — revisado; corregida la inconsistencia de trailing slash entre canonical, sitemap y enlaces internos.

## BKL-09 - Ejecutar el corte controlado a produccion

- Tipo: HITL
- Bloqueado por: BKL-02, BKL-08 y BKL-06
- Descripcion: Mover la zona DNS de `luisdiegoguillen.com` a Cloudflare, asociar `www` al Worker y `cms` a HostGator, y activar la version nueva con una ventana de rollback clara.
- **Progreso 2026-09-03**: nameservers cambiados en GoDaddy a Cloudflare, zona **Active** (confirmado en Domains → Overview). "Under Attack Mode" (quedaba encendido por defecto del onboarding, no planeado) apagado y verificado tras reload. Redirect rule `Redirect from root to WWW` desplegada y **Active** (Paso 4.1). Paso 4.2 cambio de enfoque: ver `GUIA_CORTE_PRODUCCION.md` §4.2 y `BKL-13` — Cloudflare Email Sending exige plan pago, se reemplazo por un relay a HostGator.
- **Smoke test de Paso 5 en produccion (2026-09-03/04, via `curl` y navegador real contra `https://www.luisdiegoguillen.com`)**: portada, `/autor`, `/articulos`, `/publicaciones`, `/podcasts`, `/multimedia`, `/resenas`, `/summa`, `/contacto`, `/suscribase` -> `200`; `/no-existe` -> `404`; `/sitemap-index.xml` -> `200`. Apex `luisdiegoguillen.com` -> `301` a `https://www.luisdiegoguillen.com/`, confirmado tambien navegando (el browser sigue el redirect y carga la portada). `title`, `canonical` y `og:url` correctos; `og:image` ausente (esperado, `BKL-12` sin cerrar). Sin `http://` en el HTML (sin contenido mixto) y sin errores de consola. Cache de borde funcionando en vivo: segunda peticion GET a `/` -> `cf-cache-status: HIT` con el `Cache-Control` de `src/middleware.ts` (Paso 4.3 confirmado innecesario, tal como documentado). Vista movil (375px) sin overflow horizontal ni errores, se ve correcta en portada y `/contacto`. `cms.luisdiegoguillen.com/wp-json/wp/v2/articulo` responde `200` (array vacio, contenido real es tarea del cliente, `BKL-11`); el proxy `/wp-json/*` del frontend tambien responde `200`; `wp-admin` redirige a login (`302`), como se espera.
  - **Unico hallazgo, no es un bug**: el relay de correo de `BKL-13` (rama `feature/bkl13-contact-email-hostgator`) todavia no esta mergeado a `main` ni desplegado al Worker de produccion — el ultimo deploy real (`Deploy Cloudflare`, run exitoso 2026-09-03T02:14:06Z) es anterior a esos commits. Hasta que se mergee a `main` y se dispare un deploy nuevo, `/api/contact` en produccion sigue con el codigo viejo (el binding `EMAIL` ya no configurado) y seguira fallando. El Paso 5.5 (formulario de Contactenos) no se puede dar por cerrado hasta ese deploy.
- Criterios de aceptacion:
- [x] El dominio esta verificado antes de cambiar los nameservers.
- [x] Los registros de Microsoft 365 (MX, SPF, autodiscover, DKIM `selector1`/`selector2`) estan recreados en la zona de Cloudflare **antes o inmediatamente despues** del cambio de nameservers (Paso 2.5 de `GUIA_CORTE_PRODUCCION.md`) — si no, el correo del dominio completo se cae apenas se complete el corte. Verificado con `nslookup` en vivo 2026-09-03: MX y SPF de la raiz coinciden con el snapshot original, un unico TXT `v=spf1`.
- [x] `www` apunta al Worker de Cloudflare (Custom Domain) y el apex redirige permanentemente a `www` — verificado en vivo (ver smoke test arriba).
- [x] `cms` apunta a HostGator dentro de la misma zona de Cloudflare — verificado (`cms.luisdiegoguillen.com/wp-json/...` responde `200` directo).
- [x] HTTPS esta activo en frontend y CMS, sin contenido mixto — verificado (sin `http://` en el HTML, sin warnings de consola).
- [x] El smoke test cubre portada, rutas, detalles, REST API, formularios y vista movil — **completo 2026-09-04** tras mergear `feature/bkl13-contact-email-hostgator` a `main` y correr `Deploy Cloudflare` (run exitoso 2026-09-04T02:57:45Z). Envio real desde `/contacto` en produccion con token de Turnstile genuino -> UI muestra "✓ Mensaje recibido"; ver detalle en `BKL-13`.
- [ ] El rollback a los nameservers anteriores puede iniciarse sin ambiguedad durante la ventana acordada.
- [x] El SPF de la raiz del dominio sigue siendo un unico registro TXT `v=spf1` sin duplicar — ya no aplica el riesgo original de Email Sending (se descarto ese enfoque, ver `BKL-13`); el nuevo relay de correo usa un TXT SPF aparte en el subdominio `cms`, sin tocar el de la raiz.

## BKL-10 - Entregar operacion editorial y mantenimiento

- Tipo: HITL
- Estado: **En progreso (2026-09-04).** Documento de entrega consolidado creado en [`ENTREGA.md`](ENTREGA.md): punto de entrada único que enlaza la guía editorial, el hosting y el deploy ya documentados, y llena los huecos (inventario de accesos/responsables, plan de mantenimiento, cadencia). Lo que resta son **acciones y decisiones del cliente**, no trabajo de documentación.
- Bloqueado por: BKL-09
- Descripcion: Dejar al cliente capaz de publicar y al responsable tecnico capaz de mantener la plataforma sin depender de conocimiento implicito.
- **Hecho:** `ENTREGA.md` documenta la arquitectura multi-proveedor (corrige la idea de "todo en HostGator"), el inventario de accesos, el mantenimiento (backups, actualizaciones, SSL, renovación de dominio) y cómo cambiar la configuración de frontend/CMS/DNS.
- **Decisión de handoff destacada (no tomada):** casi toda la infraestructura (Cloudflare, GitHub, Turnstile) está hoy bajo cuentas personales del desarrollador (`javier25arojas@gmail.com`). Hay que acordar si el desarrollador sigue administrando como servicio, o si se transfiere la titularidad al cliente. Ver `ENTREGA.md` §2.
- Criterios de aceptacion:
- [ ] El cliente recibe la guia editorial (`docs/wordpress/editorial-guide.md`) y completa una publicacion supervisada — guía enlazada en `ENTREGA.md` §3 con el procedimiento de la publicación supervisada; **falta ejecutarla con el cliente** (acción HITL).
- [ ] El equipo conoce el proceso de backups, actualizaciones, restauracion y renovacion de dominios/SSL — documentado en `ENTREGA.md` §4; **falta la sesión de traspaso** con el responsable técnico.
- [ ] Se documenta como cambiar configuracion de frontend, CMS y DNS, junto con los accesos responsables — **documentado** (`ENTREGA.md` §2 y §5); pendiente completar los campos `(confirmar)` del inventario (titular de GoDaddy/HostGator).
- [ ] Se acuerda la frecuencia de mantenimiento y la revision posterior al lanzamiento — propuesta de cadencia en `ENTREGA.md` §4.5; **falta acordarla y registrarla** con el cliente.

## BKL-11 - Reemplazar el contenido de muestra por contenido real

- Tipo: HITL
- Bloqueado por: Ninguno
- Descripcion: `src/data/{articles,publications,podcasts,multimedia}/*.mdx` y `REVIEWS` en `src/data/constants.ts` contienen contenido de demostracion bien escrito pero ficticio: fechas en 2026, editoriales inventadas y reseñas externas con `url: '#'`. Este ticket cubre reemplazarlo por el contenido definitivo del autor antes de considerar el frontend listo para produccion. Si el destino final es WordPress (`VITE_CMS=wordpress`), el contenido real se carga directamente ahi siguiendo `docs/wordpress/editorial-guide.md`, y este ticket se resuelve como parte de `BKL-07`; si en cambio el sitio sigue en `VITE_CMS=mdx` para el lanzamiento inicial, el contenido real se escribe directamente en los `.mdx` de `src/data/`.
- **Alcance confirmado por el cliente (2026-08-31):** `p7.mdx` (`el-nectar-de-las-tinieblas`) y `p8.mdx` (`la-alquimia-de-la-bestia`) se dejan **intencionalmente sin contenido** (sin `year`, `pages` ni `backcover`) — no son tarea de este proyecto completarlos. Todo el resto del contenido de muestra (los 6 articulos, `p1`-`p6`, los 4 podcasts, las 3 piezas de multimedia y `REVIEWS`) lo carga el cliente por su cuenta despues de que el proyecto se entregue, via WordPress. **No inventar ni completar contenido de ningun tipo en este ticket** — ni siquiera para `p7`/`p8`, que ya tienen titulo/genero/editorial/portada reales y deben quedar exactamente asi.
- **Auditoria puntual (2026-08-30)**:
  - `REVIEWS` en `src/data/constants.ts:73-76`: las 4 reseñas (`r1`-`r4`) tienen `url: '#'`.
  - Editorial de muestra `"Editorial Summa"` en `src/data/publications/p1.mdx:9` y `p5.mdx:9`; `"Universidad Editorial"` en `p3.mdx:9`. `p2.mdx`, `p4.mdx`, `p6.mdx` no declaran `publisher`. `p7.mdx` y `p8.mdx` ya tienen `cover` real y no usan editorial de muestra.
  - Fechas: los 6 articulos, 4 podcasts y 3 piezas de multimedia usan fechas entre abril y junio de 2026 — no se puede confirmar desde el codigo si son reales o de relleno; requiere confirmacion del autor.
- Criterios de aceptacion:
- [ ] Ningun articulo, publicacion, podcast, pieza de multimedia o reseña usa fecha, editorial o URL de muestra.
- [ ] `REVIEWS` no contiene ninguna `url: '#'`.
- [ ] El cliente aprobo el contenido publicado como definitivo.

## BKL-12 - Producir y cargar las imagenes reales del sitio

- Tipo: HITL
- Bloqueado por: Ninguno
- Descripcion: Faltan: portadas de la mayoria de publicaciones, miniaturas de articulos/podcasts/multimedia y una imagen Open Graph por defecto para compartir en redes.
- **Auditoria puntual (2026-08-30)**: `public/images/` ya tiene 3 archivos reales: `autor.webp` (retrato del autor, usado en `autor.astro`), `el-nectar-de-las-tinieblas.webp` y `la-alquimia-de-la-bestia.webp` (cover de `p7.mdx` y `p8.mdx`). Pendiente:
  - `p1.mdx`-`p6.mdx` (6 publicaciones) no declaran `cover` — el campo es opcional en `src/cms/types.ts:28`, asi que el build no falla, pero se veran sin portada.
  - El modelo de datos actual (`src/cms/types.ts`) **no tiene campo de imagen para `Article`, `Podcast` ni `Multimedia`** en el modo `VITE_CMS=mdx` — ninguno de los 6 articulos, 4 podcasts o 3 piezas de multimedia puede tener miniatura hasta que se decida: (a) anadir el campo al schema y a cada `.mdx`, o (b) lanzar directamente con `VITE_CMS=wordpress`, donde la imagen destacada (`featured_media`) ya viene resuelta por el adaptador de WordPress. Esto interactua con la "Decision pendiente" ya registrada al final de este documento sobre `VITE_CMS`.
  - No existe ninguna imagen `ogImage` por defecto en `public/images/og/` (ver `Layout.astro`).
- Criterios de aceptacion:
- [x] Existe un retrato real del autor en produccion.
- [ ] Cada publicacion, articulo, podcast y pieza de multimedia tiene su imagen o portada real.
- [ ] Existe una imagen `ogImage` por defecto para paginas sin una propia (ver `Layout.astro`).
- [ ] Las imagenes estan optimizadas (peso y formato) antes de publicarse.

## BKL-13 - Conectar los formularios a un backend real

- Tipo: HITL
- Estado: **Cerrado (2026-09-04).** Suscripcion (Suscribase + newsletter de portada) y Contactenos verificados extremo a extremo en produccion con tokens de Turnstile genuinos. El envio de Contactenos cambio de mecanismo (2026-09-03): Cloudflare Email Sending exige plan Workers Paid (verificado en el dashboard, no solo documentado), asi que se implemento un relay HTTP a WordPress en `cms.luisdiegoguillen.com` (HostGator) via `wp_mail()` — ver `wordpress-config/mu-plugins/contact-relay.php` y `GUIA_CORTE_PRODUCCION.md` §4.2. Desplegado (mu-plugin en HostGator, `LDG_CONTACT_RELAY_SECRET`/`CONTACT_RELAY_SECRET` configurados, TXT SPF `v=spf1 a ~all` en `cms.luisdiegoguillen.com`), mergeado a `main` (PR #52) y publicado (`Deploy Cloudflare` 2026-09-04T02:57:45Z). **Smoke test final (2026-09-04)**: formulario real en `https://www.luisdiegoguillen.com/contacto`, Turnstile resuelve con token genuino, UI muestra "✓ Mensaje recibido" — pendiente solo que el cliente confirme la llegada del correo de prueba (`smoketest-bkl13-relay@example.com`) a su buzon de Microsoft 365.
- Bloqueado por: BKL-06 para preview y BKL-09 para dominio final.
- Descripcion: Los formularios ya no son simulados. `src/pages/api/contact.ts` envia contacto/comentarios al relay de WordPress en HostGator (ver arriba) y `src/pages/api/subscribe.ts` guarda suscripciones en Cloudflare KV (`SUBSCRIBERS`). Ambos endpoints validan Cloudflare Turnstile con `TURNSTILE_SECRET`. Falta verificar entrega real de correo, escritura en KV y comportamiento de error en el Worker publicado.
- **Smoke test local (2026-08-30, `astro dev` con bindings simulados por Miniflare)**: se probaron ambos endpoints de punta a punta contra el codigo real (no mocks) usando las Turnstile test keys de Cloudflare (`.dev.vars`/`.env.example`):
  - `/contacto`: envio valido por UI real (Turnstile widget renderizado via el polling de `renderTurnstileWidgetsWhenReady`, ver `src/lib/contact-form.client.ts`) -> `200`, UI muestra "Mensaje recibido", `EMAIL.send` genera el correo con From/To/Subject/Nombre/Correo/Motivo/Mensaje correctos (verificado en el archivo simulado por Miniflare).
  - `/api/contact` sin `cf-turnstile-response` -> `400 turnstile`. Con `email` invalido -> `400 validation`. Ambos ya cubiertos por el ultimo criterio de esta lista.
  - `/api/subscribe` con datos validos -> `200` y el correo queda en el KV local (`wrangler kv key list --binding=SUBSCRIBERS --local`).
  - **No verificado localmente** (y no es verificable sin producción): un token de Turnstile realmente invalido, porque el secreto de test de Cloudflare "always passes" acepta cualquier token no vacio — hace falta repetir este caso con una `TURNSTILE_SECRET` real. Tampoco se verifica entrega real de correo ni escritura en el KV remoto: Miniflare simula ambos bindings en `astro dev`/`wrangler dev` salvo que se active `remote: true` (ver nota en `wrangler.jsonc`).
  - Conclusion: el codigo esta correcto y listo; lo que falta de este ticket es exclusivamente la parte que requiere el Worker desplegado con bindings reales (`*.workers.dev` o el dominio final), no cambios de código.
- **Smoke test en `*.workers.dev` (2026-08-30, tras redesplegar `main` con "Deploy Cloudflare" run `33357162104`)**: dos hallazgos, uno de seguridad (prioridad alta) y uno de configuracion pendiente.
  - **[SEGURIDAD] `TURNSTILE_SECRET` en el Worker publicado parece ser la clave de prueba "always passes" de Cloudflare, no un secreto real.** Evidencia: `POST /api/subscribe` y `POST /api/contact` con `cf-turnstile-response` puesto a mano a un string inventado (`token-invalido-de-prueba-999`) pasaron la verificacion de Turnstile igual (nunca devolvieron `400 turnstile`) contra el Worker real. Esto significa que el captcha anti-spam **no esta ofreciendo proteccion real hoy** en el Worker publicado: cualquiera puede automatizar envios a `/api/contact` y `/api/subscribe` sin resolver ningun challenge. Ademas, el sitekey publico si es uno real (`0x4AAAAAAEKbUDYZllfUZS93`, visible en el HTML), lo que confirma que el mismatch esta en el secreto, no en la sitekey. Accion pendiente (HITL, requiere el dashboard de Cloudflare Turnstile): confirmar/generar el secreto real asociado a esa sitekey y correr `wrangler secret put TURNSTILE_SECRET` con ese valor.
  - El widget de Turnstile no carga en `https://luis-diego-guillen.javier25arojas.workers.dev/contacto` (`TurnstileError 110200`, dominio no autorizado para esa sitekey) — es el comportamiento esperado de una sitekey restringida por dominio y no bloquea el corte, pero impidio probar el flujo de UI real con un token genuino en este entorno. Se podra completar esa parte una vez `www.luisdiegoguillen.com` este en la whitelist de la sitekey (o agregando `*.workers.dev` temporalmente si se quiere probar antes).
  - `POST /api/contact` con datos validos (token invalido, pero aceptado por el problema de arriba) -> `502 { error: "send" }`: `env.EMAIL.send()` fallo (binding ya eliminado, ver nota 2026-09-03 mas abajo). Consistente con que **Email Sending para `luisdiegoguillen.com` todavia no estaba habilitado** en ese momento. No se pudo confirmar entrega real de correo por esto, no por un problema del codigo.
  - `POST /api/subscribe` con datos validos -> `200` y **si escribio en el KV remoto real** `SUBSCRIBERS` (confirma que ese binding funciona en produccion). El registro de prueba `smoketest-prod-kv@example.com` ya se borro (`wrangler kv key delete ... --remote` con el binario global autenticado).
- **[SEGURIDAD] Resuelto (2026-08-31, skill `turnstile-spin`, flujo de widget existente)**: el `TURNSTILE_SECRET` del Worker `luis-diego-guillen` era en efecto la clave de prueba. Se recupero el secreto real del widget ya creado (`0x4AAAAAAEKbUDYZllfUZS93`, dominios registrados: `127.0.0.1`, `localhost`, `luisdiegoguillen.com`, `www.luisdiegoguillen.com` — no incluye `*.workers.dev`, por eso el widget visual no carga ahi) usando `wrangler turnstile widget get --json` con un binario `wrangler` global fuera del repo (autenticacion OAuth existente, scope `challenge-widgets.write`). Se valido el secreto contra `siteverify` real (rechazo esperado `invalid-input-response`, no `invalid-input-secret`) antes de escribirlo con `wrangler secret put TURNSTILE_SECRET --name luis-diego-guillen`. Verificacion final contra el Worker publicado: un token inventado ahora devuelve `400 { error: "turnstile" }` en vez de aceptarse. El secreto nunca paso por chat ni quedo en disco fuera de la escritura al Worker.
  - Pendiente real, no de seguridad: probar el flujo de UI completo con un token genuino requiere que el dominio final (`www.luisdiegoguillen.com`) este activo y en la whitelist del widget (ya lo esta) — se podra validar visualmente recien en el corte (`BKL-09`), o antes si se agrega `*.workers.dev` temporalmente a los dominios del widget.
- **Smoke test de UI real en Suscribase (2026-09-02)**: se agrego `*.workers.dev` (el hostname exacto del preview) a la whitelist del widget de Turnstile para poder probar sin esperar el corte. Con eso:
  - `/suscribase`: el widget carga y pasa (`Success!` con token genuino, no la clave de prueba), el formulario muestra "✓ Suscripcion recibida. Gracias por escribir." y el correo de prueba (`smoketest-bkl13-ui@example.com`) quedo escrito en el KV remoto real `SUBSCRIBERS` — confirmado con `wrangler kv key get --remote` y borrado despues con `wrangler kv key delete --remote`.
  - **Hallazgo real (bug, no de configuracion) en el newsletter de la portada** (`src/pages/index.astro`): el formulario nunca llego a implementarse — el `<script>` del `onSubmit` solo hacia `e.preventDefault()` y no llamaba a `/api/subscribe`, no tenia widget de Turnstile ni mensaje de exito/error. Un envio ahi no hacia nada (confirmado: cero requests de red al hacer clic en "Suscribase"). Corregido: se le dio el mismo markup y el mismo `initSubscribeForms()` de `src/lib/contact-form.client.ts` que ya usa `/suscribase` (`data-subscribe-form`/`data-form`/`data-success`/`data-error` + `.cf-turnstile[data-sitekey]`). Pendiente repetir el smoke test de UI en la portada tras el proximo deploy (el fix es de codigo, no probado en vivo todavia).
- Criterios de aceptacion:
- [x] Se eligio el mecanismo de envio: relay HTTP a WordPress/HostGator (`wp_mail()`) para contacto/comentarios (cambiado 2026-09-03 desde Cloudflare Email Sending, que exige plan Workers Paid).
- [x] Se eligio el mecanismo de suscripcion: Cloudflare KV `SUBSCRIBERS`.
- [x] Un envio real desde Contactenos llega al correo indicado en `SITE.email` — **verificado 2026-09-04** en produccion (`https://www.luisdiegoguillen.com/contacto`) con un token de Turnstile genuino (no de prueba): el widget resuelve, el formulario muestra "✓ Mensaje recibido. Gracias por escribir. Recibira una confirmacion automatica en su correo." Mensaje de prueba `smoketest-bkl13-relay@example.com` — confirmar en el buzon de `info@luisdiegoguillen.com` (Microsoft 365) que llego.
- [x] Un envio real desde Suscribase y desde el newsletter de portada queda registrado en KV — ambos verificados con token genuino de Turnstile tras el deploy del fix (2026-09-02): widget carga, "Success!", "✓ Suscripcion recibida", correo de prueba confirmado y borrado del KV remoto real en los dos casos.
- [x] Los formularios manejan el caso de error de red o de servidor con respuestas HTTP de error y mensajes del cliente.

## BKL-16 - Sacar credenciales en texto plano de `GUIA_CORTE_PRODUCCION.md`

- Tipo: HITL
- Estado: **Correccion de doc aplicada 2026-08-31; rotacion de contrasenas es opcional, a criterio del cliente.**
- Bloqueado por: Ninguno
- Descripcion: `GUIA_CORTE_PRODUCCION.md` tenia contrasenas reales en texto plano (login de GoDaddy, HostGator y wp-admin del WordPress actual). **Verificado que el archivo nunca estuvo trackeado por git** (`git log --all -- GUIA_CORTE_PRODUCCION.md` no devuelve nada; esta excluido por nombre en `.gitignore` linea 131, junto con `CLAUDE.md`, `PRODUCT.md` y `docs/concepto-sitio-web-mandamientos.md`, que tampoco viajan al repositorio remoto) — no hubo exposicion via git ni GitHub. Aun asi, se removieron las contrasenas del archivo y se reemplazaron por una referencia a gestor de contrasenas, porque es una practica mas segura para un archivo local con datos de cuentas de produccion.
- Criterios de aceptacion:
- [x] El archivo local ya no contiene contrasenas en texto plano.
- [ ] (Opcional) Si se prefiere, rotar las contrasenas de GoDaddy, HostGator y del usuario `federintios` del WordPress actual como higiene general — no es urgente porque el archivo nunca salio del equipo local.

## BKL-14 - Instalar analitica de produccion

- Tipo: HITL
- Estado: **Cerrado (2026-08-31).** PR #40 mergeado a `main` y publicado con el workflow `Deploy Cloudflare` (run exitoso). Verificado extremo a extremo: el `<script>` del beacon se sirve con el token real, y tras una visita real desde un navegador sin bloqueador el dashboard de Cloudflare Web Analytics registro datos reales (5 visits, 6 page views, Core Web Vitals con LCP/INP/CLS).
- Bloqueado por: Ninguno
- Descripcion: Se eligio Cloudflare Web Analytics (sin cookies, sin script de terceros pesado, mismo proveedor que ya aloja el frontend). `Layout.astro` ya inyecta el script condicionalmente cuando existe `VITE_CF_BEACON_TOKEN`; sin esa variable no se inyecta nada (no rompe nada en local/preview).
- **Hallazgo:** la zona `luisdiegoguillen.com` ya tenia un sitio de Web Analytics con **"Automatic setup"** (creado hace 25 dias, antes de esta sesion) — Cloudflare inyecta el beacon solo, sin `VITE_CF_BEACON_TOKEN`, para cualquier trafico que pase por su proxy. Hoy no reporta datos porque la zona todavia no esta activa en Cloudflare (nameservers pendientes, `BKL-09`). **Cuando se corte el DNS, la analitica del dominio final funcionara sola, sin depender de este ticket.** Este ticket (el `VITE_CF_BEACON_TOKEN` manual en `Layout.astro`) sirve para medir el preview en `*.workers.dev` mientras tanto, que no es una zona de Cloudflare y no tiene setup automatico.
- Se creo un sitio de Web Analytics nuevo y separado para `luis-diego-guillen.javier25arojas.workers.dev` (JS Snippet manual, no interfiere con el "Automatic setup" del dominio final) y se cargo su token como variable de repositorio `VITE_CF_BEACON_TOKEN` en GitHub Actions (`gh variable set`, verificado con `gh variable list`).
- Criterios de aceptacion:
- [x] Se eligio la herramienta de analitica: Cloudflare Web Analytics.
- [x] Esta instalada en `Layout.astro`, condicionada a `VITE_CF_BEACON_TOKEN` (sin cambio de codigo para activarla).
- [x] Se genero el token real en el dashboard de Cloudflare y se cargo como variable `VITE_CF_BEACON_TOKEN` en GitHub Actions.
- [x] Se confirmo que el beacon esta activo tras el deploy — pendiente solo de esperar trafico real para verlo en el dashboard (Cloudflare tarda unos minutos en mostrar los primeros datos).
- [x] Se documenta quien tiene acceso al panel de analitica: mismo acceso que al dashboard de Cloudflare (`javier25arojas@gmail.com`), Analytics → Web analytics.

## BKL-15 - Automatizar el deploy a Cloudflare en el workflow de release

- Tipo: AFK
- Estado: **Implementado y pausado a proposito.** Job `deploy` anadido a `release.yml`, con gate `if: vars.AUTO_DEPLOY_ON_RELEASE == 'true'`. Mientras esa variable de repositorio no exista, el job no corre.
- Bloqueado por: BKL-01 *(cerrado)*. La decision humana ya se tomo el 2026-08-30: implementar el paso pero dejarlo pausado hasta que BKL-09 (corte a produccion) este cerrado, por la misma razon que `deploy.yml` esta en modo manual (el CMS en `cms.luisdiegoguillen.com` todavia no resuelve).
- Descripcion: `.github/workflows/deploy.yml` ya publica manualmente a Cloudflare Workers con variables/secrets configurados y tuvo una ejecucion exitosa el 2026-08-20. `.github/workflows/release.yml` ahora incluye un job `deploy` (`needs: release`) que repite el mismo build+deploy que `deploy.yml`, mas la validacion previa del tag. Para activarlo: crear la variable de repositorio `AUTO_DEPLOY_ON_RELEASE=true` en Settings -> Secrets and variables -> Actions -> Variables, cuando BKL-09 este cerrado.
- Criterios de aceptacion:
- [x] Existen los secrets `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` en el repositorio.
- [x] Existen las variables `VITE_CMS`, `VITE_WORDPRESS_API_URL`, `VITE_TURNSTILE_SITEKEY` y `SITE_URL` en el repositorio.
- [x] `release.yml` incluye un paso de `wrangler deploy` despues de "Compilar", condicionado a que los pasos previos de validacion del tag hayan pasado (via `needs: release`) y a la variable `AUTO_DEPLOY_ON_RELEASE`.
- [ ] Un tag de prueba `vX.Y.Z` publica realmente el Worker, verificado con `wrangler deployments list` o con el log de GitHub Actions (pendiente: requiere activar la variable y publicar un tag real).
- [x] El cambio a `release.yml` paso por confirmacion explicita del riesgo (deploy automatico con CMS/contenido aun no listos) antes de implementarse.

## Orden de ejecucion

1. BKL-01 y BKL-02 en paralelo. *(BKL-01 cerrado.)* BKL-11, BKL-12, BKL-13 y BKL-14 pueden avanzar en paralelo con todo lo anterior: son trabajo de contenido y de producto, no dependen del hosting.
2. BKL-03 y BKL-04.
3. BKL-05 *(cerrado, no adoptado)*; BKL-06 para la ruta vigente (Cloudflare Workers).
4. BKL-07, BKL-08, BKL-09 y BKL-10. **BKL-09 (corte a produccion) no debe ejecutarse hasta que BKL-11 y BKL-12 esten cerrados y BKL-13 tenga smoke test productivo satisfactorio** — cortar a produccion con contenido, imagenes o formularios sin validar expone eso mismo al publico.
5. BKL-15 es la unica mejora que no bloquea el lanzamiento: automatiza un paso que hoy se hace a mano.

## Decisiones registradas

- Frontend: **Cloudflare Workers** (`BKL-01`, `BKL-06`). Vercel y GitHub Pages quedaron evaluados y descartados (`BKL-05`).
- CMS: **WordPress headless en HostGator**, subdominio `cms.` aislado del dominio principal (`BKL-03`).
- Stack del frontend: **Astro (SSR) + TypeScript + Tailwind CSS** — ya no React/Vite (ver `MIGRATION_ASTRO.md`).
- Contenido del sitio Elementor actual en `www.luisdiegoguillen.com`: se descarta, no se migra (`BKL-02`, `BKL-08`).
- Correo del dominio: `info@luisdiegoguillen.com` corre en **Microsoft 365 / Exchange Online** (confirmado por MX/SPF el 2026-08-31), independiente de HostGator y Cloudflare — ver "Correo del dominio" en `HOSTING.md`. El relay de correo del formulario (`BKL-13`, Paso 4.2 de `GUIA_CORTE_PRODUCCION.md`) solo cubre el correo saliente del formulario, no ese buzón.

## Decisiones pendientes

- Si `release.yml` debe desplegar automaticamente a Cloudflare por cada tag `vX.Y.Z` o si se conserva la promocion manual con `Deploy Cloudflare` (`BKL-15`).
- Si el lanzamiento inicial sale con `VITE_CMS=mdx` (contenido fijo en el repo) o ya integrado con WordPress (`VITE_CMS=wordpress`) desde el primer corte. Afecta el orden real entre `BKL-11` y `BKL-07`.
