# Backlog de despliegue

## Objetivo

Publicar el frontend Astro (TypeScript + Tailwind CSS, SSR en Cloudflare Workers) en `https://www.luisdiegoguillen.com` y administrar el contenido mediante WordPress headless en HostGator, sin interrumpir el sitio actual y con un rollback verificable.

## Arquitectura objetivo

```text
www.luisdiegoguillen.com  -> Frontend Astro (SSR) en Cloudflare Workers
cms.luisdiegoguillen.com  -> WordPress headless administrado en HostGator
luisdiegoguillen.com      -> Redireccion permanente a www
```

Decision cerrada: Cloudflare Workers para el frontend (adaptador `@astrojs/cloudflare`) y HostGator para el CMS WordPress headless, en un subdominio (`cms.`) aislado del dominio principal. Vercel y GitHub Pages fueron evaluados como alternativas de frontend y quedaron descartados como destino final (ver `BKL-01` y `BKL-05`). El detalle tecnico completo de esta arquitectura vive en
[`docs/superpowers/specs/2026-08-04-despliegue-wordpress-cloudflare-design.md`](docs/superpowers/specs/2026-08-04-despliegue-wordpress-cloudflare-design.md)
y el plan de ejecucion en
[`docs/superpowers/plans/2026-08-04-despliegue-wordpress-cloudflare.md`](docs/superpowers/plans/2026-08-04-despliegue-wordpress-cloudflare.md).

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
- Bloqueado por: Ninguno
- Descripcion: El dominio `www.luisdiegoguillen.com` sirve hoy un WordPress clasico (tema Elementor) sin contenido real del cliente. Aun asi, se respalda por completo antes de sobrescribirlo (accion irreversible sobre un sistema en produccion) y se documentan los registros DNS actuales para poder revertir durante el corte.
- Criterios de aceptacion:
- [ ] Existe un backup descargado de archivos y base de datos del WordPress actual.
- [ ] Se documentan los registros DNS actuales, sus TTL y el procedimiento de restauracion.
- [ ] El hosting actual permanece operativo hasta que el smoke test de produccion sea satisfactorio.
- [ ] Se identifican los administradores autorizados para cambiar DNS y restaurar el sitio.

## BKL-03 - Aprovisionar WordPress de produccion en HostGator

- Tipo: HITL
- Bloqueado por: BKL-02
- Descripcion: Crear una instalacion WordPress **nueva y aislada** para el CMS bajo `cms.luisdiegoguillen.com` (no se reutiliza el WordPress actual de `www`), con HTTPS y acceso editorial seguro.
- Criterios de aceptacion:
- [ ] El subdominio tiene document root independiente del sitio actual.
- [ ] WordPress responde por HTTPS y `cms.luisdiegoguillen.com/wp-admin` permite iniciar sesion.
- [ ] Estan activados copias de seguridad verificadas, actualizaciones y proteccion de inicio de sesion.
- [ ] El cliente dispone de un usuario `Editor`; la cuenta `Administrator` se reserva para mantenimiento tecnico.

## BKL-04 - Configurar el contrato editorial de WordPress

- Tipo: HITL
- Bloqueado por: BKL-03
- Descripcion: El modelo de contenido (Custom Post Types + campos ACF/Meta Box) ya esta definido por codigo en `wordpress-config/mu-plugins/site-content.php` y probado contra el frontend (`src/cms/adapters/wordpress.mappers.test.ts`). Este ticket es sobre **desplegar ese archivo en la instancia de produccion** y demostrar que un editor puede publicar una pieza completa — no sobre disenar el modelo.
- Criterios de aceptacion:
- [ ] Existen los CPT `articulo`, `publicacion`, `podcast`, `multimedia` y `resena`, con REST bases identicos y `show_in_rest=true`.
- [ ] Los campos ACF/Meta Box coinciden con `docs/wordpress/content-model.md`, incluidos nombres, tipos y grupos de contenido.
- [ ] Existe la pagina `ajustes-del-sitio` y sus campos globales aparecen en la REST API.
- [ ] Un `articulo` publicado devuelve titulo, slug, imagen destacada y objeto `acf` desde `/wp-json/wp/v2/articulo`.

## BKL-05 - Spike de viabilidad para GitHub Pages

- Tipo: AFK
- Estado: **Cerrado, no adoptado.**
- Bloqueado por: BKL-01, BKL-03
- Descripcion: Se construyo un spike aislado de GitHub Pages (`.github/workflows/deploy-pages.yml`, sigue en el repo sin usarse en produccion). Resultado: publica el build estatico con rutas limpias, pero no ofrece SSR ni un proxy nativo para la REST API de WordPress — ambos ya resueltos por Cloudflare Workers. Se descarta como plataforma de produccion.
- Criterios de aceptacion:
- [x] El workflow de spike existe y genera un build estatico de prueba.
- [x] Se documento la limitacion (sin SSR, sin proxy nativo de WordPress) como motivo de descarte.
- [x] Cloudflare Workers queda como plataforma aprobada en su lugar (`BKL-01`).

## BKL-06 - Configurar el despliegue de frontend recomendado

- Tipo: AFK
- Estado: Repropuesto a Cloudflare Workers. La implementacion original fue para Vercel (`DEPLOY_VERCEL.md`, adaptador `@astrojs/vercel`), que sigue en el repo pero ya no es la ruta de produccion.
- Bloqueado por: BKL-01, BKL-03
- Descripcion: Preparar el despliegue continuo del frontend en Cloudflare Workers, con proxy de WordPress y cache de borde para todas las rutas. Ver `DEPLOY_CLOUDFLARE.md` y el Task 2/Task 5 de `docs/superpowers/plans/2026-08-04-despliegue-wordpress-cloudflare.md`.
- Criterios de aceptacion:
- [ ] El proyecto compila con `pnpm run build:cloudflare` y `wrangler deploy` publica el resultado en un entorno de preview (`*.workers.dev`).
- [ ] La configuracion usa `VITE_CMS=wordpress` y `VITE_WORDPRESS_API_URL=https://cms.luisdiegoguillen.com/wp-json/wp/v2`.
- [ ] `/wp-json/*` se reenvia al CMS sin exponer CORS al navegador.
- [ ] Las recargas directas de rutas publicas y detalles por slug responden con la aplicacion, no con 404.
- [ ] Las publicaciones nuevas no quedan retenidas indefinidamente por cache.

## BKL-07 - Validar una pieza editorial de extremo a extremo

- Tipo: HITL
- Bloqueado por: BKL-04 y BKL-06
- Descripcion: Publicar un articulo de prueba desde WordPress y validarlo en el frontend de preview de Cloudflare Workers como lo hara el cliente.
- Criterios de aceptacion:
- [ ] El editor crea un borrador, completa los campos requeridos y lo publica sin tocar el repositorio.
- [ ] El articulo aparece en `/articulos` y en su ruta de detalle con el slug esperado.
- [ ] La imagen destacada, fecha, cuerpo y campos ACF se visualizan correctamente.
- [ ] El borrador deja de ser visible para visitantes y una publicacion programada respeta su fecha.

## BKL-08 - Migrar el contenido y proteger SEO

- Tipo: HITL
- Bloqueado por: BKL-07
- Descripcion: El sitio actual (`www.luisdiegoguillen.com`) no tiene contenido real del cliente que migrar — es un WordPress clasico con contenido placeholder, se descarta sin migracion. Este ticket queda acotado a: revisar `robots.txt`, sitemap y metadatos antes del corte, y confirmar que no hay URLs indexadas del sitio anterior que deban redirigirse.
- Criterios de aceptacion:
- [ ] Se confirma que no hay URLs del sitio Elementor actual indexadas que requieran redireccion 301.
- [ ] La estrategia de indexacion (SSR en cada ruta, ya vigente en Astro) se verifica en produccion, no queda como decision pendiente.
- [ ] Se revisan `robots.txt`, sitemap y metadatos antes del corte.

## BKL-09 - Ejecutar el corte controlado a produccion

- Tipo: HITL
- Bloqueado por: BKL-02, BKL-08 y BKL-06
- Descripcion: Mover la zona DNS de `luisdiegoguillen.com` a Cloudflare, asociar `www` al Worker y `cms` a HostGator, y activar la version nueva con una ventana de rollback clara.
- Criterios de aceptacion:
- [ ] El dominio esta verificado antes de cambiar los nameservers.
- [ ] `www` apunta al Worker de Cloudflare (Custom Domain) y el apex redirige permanentemente a `www`.
- [ ] `cms` apunta a HostGator dentro de la misma zona de Cloudflare.
- [ ] HTTPS esta activo en frontend y CMS, sin contenido mixto.
- [ ] El smoke test cubre portada, rutas, detalles, REST API, formularios y vista movil.
- [ ] El rollback a los nameservers anteriores puede iniciarse sin ambiguedad durante la ventana acordada.

## BKL-10 - Entregar operacion editorial y mantenimiento

- Tipo: HITL
- Bloqueado por: BKL-09
- Descripcion: Dejar al cliente capaz de publicar y al responsable tecnico capaz de mantener la plataforma sin depender de conocimiento implicito.
- Criterios de aceptacion:
- [ ] El cliente recibe la guia editorial (`docs/wordpress/editorial-guide.md`) y completa una publicacion supervisada.
- [ ] El equipo conoce el proceso de backups, actualizaciones, restauracion y renovacion de dominios/SSL.
- [ ] Se documenta como cambiar configuracion de frontend, CMS y DNS, junto con los accesos responsables.
- [ ] Se acuerda la frecuencia de mantenimiento y la revision posterior al lanzamiento.

## Orden de ejecucion

1. BKL-01 y BKL-02 en paralelo. *(BKL-01 cerrado.)*
2. BKL-03 y BKL-04.
3. BKL-05 *(cerrado, no adoptado)*; BKL-06 para la ruta vigente (Cloudflare Workers).
4. BKL-07, BKL-08, BKL-09 y BKL-10.

## Decisiones registradas

- Frontend: **Cloudflare Workers** (`BKL-01`, `BKL-06`). Vercel y GitHub Pages quedaron evaluados y descartados (`BKL-05`).
- CMS: **WordPress headless en HostGator**, subdominio `cms.` aislado del dominio principal (`BKL-03`).
- Stack del frontend: **Astro (SSR) + TypeScript + Tailwind CSS** — ya no React/Vite (ver `MIGRATION_ASTRO.md`).
- Contenido del sitio Elementor actual en `www.luisdiegoguillen.com`: se descarta, no se migra (`BKL-02`, `BKL-08`).
