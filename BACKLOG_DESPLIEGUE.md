# Backlog de despliegue

## Objetivo

Publicar el frontend React/Vite en `https://www.luisdiegoguillen.com` y administrar el contenido mediante WordPress en HostGator, sin interrumpir el sitio actual y con un rollback verificable.

## Arquitectura objetivo

```text
www.luisdiegoguillen.com  -> Frontend estatico
cms.luisdiegoguillen.com  -> WordPress administrado en HostGator
luisdiegoguillen.com      -> Redireccion permanente a www
```

Ruta recomendada: Vercel para el frontend y HostGator para el CMS. Vercel permite un proxy de la REST API y fallback para las rutas SPA.

Alternativa condicionada: GitHub Pages. Puede publicar el build estatico y aceptar dominios personalizados, pero no aporta proxy para WordPress ni fallback nativo para las rutas de `createBrowserRouter`. Solo se aprueba si el spike BKL-05 verifica CORS, recargas de rutas y URLs de detalle sin degradar las URLs publicas.

## Convenciones

- **HITL**: requiere acceso, una decision o validacion humana.
- **AFK**: puede implementarse de forma autonoma cuando sus bloqueos se resuelvan.
- No se cambia el DNS de `www` hasta completar BKL-09.
- No se usa el Docker Compose local como infraestructura de produccion.

## BKL-01 - Elegir y registrar la plataforma del frontend

- Tipo: HITL
- Bloqueado por: Ninguno
- Descripcion: Comparar Vercel y GitHub Pages usando las restricciones reales del sitio, y dejar una decision de arquitectura registrada.
- Criterios de aceptacion:
- [ ] Se confirma que el repositorio y el plan de GitHub permiten GitHub Pages, si esta alternativa sigue en evaluacion.
- [ ] Se aprueba Vercel como ruta principal o GitHub Pages tras superar BKL-05.
- [ ] Se decide el dominio canonico `www` y la redireccion del apex.
- [ ] Se registra quien controla el DNS, HostGator, GitHub y la cuenta del proveedor del frontend.

## BKL-02 - Proteger el sitio actual y preparar el rollback

- Tipo: HITL
- Bloqueado por: Ninguno
- Descripcion: Respaldar el sitio actual y documentar los registros DNS para poder volver a la version existente durante el corte.
- Criterios de aceptacion:
- [ ] Existe un backup descargado de archivos y base de datos del WordPress actual.
- [ ] Se documentan los registros DNS actuales, sus TTL y el procedimiento de restauracion.
- [ ] El hosting actual permanece operativo hasta que el smoke test de produccion sea satisfactorio.
- [ ] Se identifican los administradores autorizados para cambiar DNS y restaurar el sitio.

## BKL-03 - Aprovisionar WordPress de produccion en HostGator

- Tipo: HITL
- Bloqueado por: BKL-02
- Descripcion: Crear una instalacion WordPress aislada para el CMS bajo `cms.luisdiegoguillen.com`, con HTTPS y acceso editorial seguro.
- Criterios de aceptacion:
- [ ] El subdominio tiene document root independiente del sitio actual.
- [ ] WordPress responde por HTTPS y `cms.luisdiegoguillen.com/wp-admin` permite iniciar sesion.
- [ ] Estan activados copias de seguridad verificadas, actualizaciones y proteccion de inicio de sesion.
- [ ] El cliente dispone de un usuario `Editor`; la cuenta `Administrator` se reserva para mantenimiento tecnico.

## BKL-04 - Configurar el contrato editorial de WordPress

- Tipo: HITL
- Bloqueado por: BKL-03
- Descripcion: Habilitar el modelo de contenido que consume el frontend y demostrar que un editor puede publicar una pieza completa.
- Criterios de aceptacion:
- [ ] Existen los CPT `articulo`, `publicacion`, `podcast`, `multimedia` y `resena`, con REST bases identicos y `show_in_rest=true`.
- [ ] Los campos ACF coinciden con `docs/wordpress/content-model.md`, incluidos nombres, tipos y grupos de contenido.
- [ ] Existe la pagina `ajustes-del-sitio` y sus campos globales aparecen en la REST API.
- [ ] Un `articulo` publicado devuelve titulo, slug, imagen destacada y objeto `acf` desde `/wp-json/wp/v2/articulo`.

## BKL-05 - Spike de viabilidad para GitHub Pages

- Tipo: AFK
- Bloqueado por: BKL-01, BKL-03
- Descripcion: Construir una prueba aislada de GitHub Pages para decidir con evidencia si puede sustituir a Vercel como hosting del frontend.
- Criterios de aceptacion:
- [ ] Un workflow de GitHub Actions genera `dist` con `pnpm build` y lo publica en un entorno de Pages de prueba.
- [ ] El frontend se conecta a WordPress mediante URL absoluta y CORS limitado al origen de GitHub Pages.
- [ ] Una carga directa y una recarga de `/autor` y `/articulos/<slug>` funcionan sin 404 ni URLs con hash.
- [ ] Se prueba un dominio temporal o de preview sin afectar `www`.
- [ ] Si cualquier criterio falla, se documenta el resultado y Vercel queda como plataforma aprobada.

## BKL-06 - Configurar el despliegue de frontend recomendado

- Tipo: AFK
- Bloqueado por: BKL-01, BKL-03
- Descripcion: Preparar el despliegue continuo del frontend en Vercel, con proxy de WordPress y fallback seguro para todas las rutas SPA.
- Criterios de aceptacion:
- [ ] El proyecto compila con `pnpm build` y publica el contenido de `dist` en un entorno de preview.
- [ ] La configuracion usa `VITE_CMS=wordpress` y `VITE_WORDPRESS_API_URL=/wp-json/wp/v2`.
- [ ] `/wp-json/*` se reenvia a `https://cms.luisdiegoguillen.com/wp-json/*` sin exponer CORS al navegador.
- [ ] Las recargas directas de rutas publicas y detalles por slug responden con la aplicacion, no con 404.
- [ ] Las publicaciones nuevas no quedan retenidas indefinidamente por cache.

## BKL-07 - Validar una pieza editorial de extremo a extremo

- Tipo: HITL
- Bloqueado por: BKL-04 y BKL-06, o BKL-04 y BKL-05 si GitHub Pages fue aprobado
- Descripcion: Publicar un articulo de prueba desde WordPress y validarlo en el frontend de preview como lo hara el cliente.
- Criterios de aceptacion:
- [ ] El editor crea un borrador, completa los campos requeridos y lo publica sin tocar el repositorio.
- [ ] El articulo aparece en `/articulos` y en su ruta de detalle con el slug esperado.
- [ ] La imagen destacada, fecha, cuerpo y campos ACF se visualizan correctamente.
- [ ] El borrador deja de ser visible para visitantes y una publicacion programada respeta su fecha.

## BKL-08 - Migrar el contenido y proteger SEO

- Tipo: HITL
- Bloqueado por: BKL-07
- Descripcion: Transferir el contenido real al CMS nuevo y preservar la capacidad de los usuarios y buscadores para encontrar las URLs existentes.
- Criterios de aceptacion:
- [ ] Se migran contenidos, medios, fechas y slugs de articulos, publicaciones, podcasts, multimedia y resenas.
- [ ] Existe un inventario de URLs antiguas y su destino nuevo o redireccion 301 correspondiente.
- [ ] Se decide y ejecuta la estrategia de indexacion para la SPA: pre-renderizado/SSR o una aceptacion explicita de su limitacion SEO.
- [ ] Se revisan `robots.txt`, sitemap, metadatos y enlaces canonicos antes del corte.

## BKL-09 - Ejecutar el corte controlado a produccion

- Tipo: HITL
- Bloqueado por: BKL-02, BKL-08 y BKL-06, o BKL-02, BKL-08 y BKL-05 si GitHub Pages fue aprobado
- Descripcion: Asociar el dominio publico a la plataforma aprobada y activar la version nueva con una ventana de rollback clara.
- Criterios de aceptacion:
- [ ] El dominio esta verificado antes de cambiar los registros DNS.
- [ ] `www` apunta al frontend aprobado y el apex redirige permanentemente a `www`.
- [ ] HTTPS esta activo en frontend y CMS, sin contenido mixto.
- [ ] El smoke test cubre portada, rutas, detalles, REST API, formularios y vista movil.
- [ ] El rollback a los registros anteriores puede iniciarse sin ambiguedad durante la ventana acordada.

## BKL-10 - Entregar operacion editorial y mantenimiento

- Tipo: HITL
- Bloqueado por: BKL-09
- Descripcion: Dejar al cliente capaz de publicar y al responsable tecnico capaz de mantener la plataforma sin depender de conocimiento implicito.
- Criterios de aceptacion:
- [ ] El cliente recibe la guia editorial y completa una publicacion supervisada.
- [ ] El equipo conoce el proceso de backups, actualizaciones, restauracion y renovacion de dominios/SSL.
- [ ] Se documenta como cambiar configuracion de frontend, CMS y DNS, junto con los accesos responsables.
- [ ] Se acuerda la frecuencia de mantenimiento y la revision posterior al lanzamiento.

## Orden de ejecucion

1. BKL-01 y BKL-02 en paralelo.
2. BKL-03 y BKL-04.
3. BKL-05 solo si GitHub Pages sigue como alternativa; BKL-06 para la ruta recomendada.
4. BKL-07, BKL-08, BKL-09 y BKL-10.

## Decision pendiente

Vercel es la opcion recomendada hasta que BKL-05 demuestre que GitHub Pages conserva las rutas limpias, permite el acceso seguro a WordPress y no empeora el despliegue ni el SEO.
