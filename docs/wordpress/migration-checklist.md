# WordPress Headless Migration Checklist

## Antes de cargar contenido

- WordPress tiene HTTPS activo.
- Los CPT existen y tienen `show_in_rest=true`.
- ACF está activo.
- Los grupos ACF están asociados al CPT correcto.
- La página de ajustes del sitio existe.
- El usuario del cliente tiene rol `Editor`.
- XML-RPC está deshabilitado si no se necesita.
- Login tiene 2FA o rate limiting.
- CORS permite solo el dominio del frontend.

## Carga de contenido

- Artículos migrados.
- Publicaciones migradas.
- Podcasts migrados.
- Multimedia migrada.
- Reseñas migradas.
- Slugs comparados contra el inventario del contenido.

## Validación técnica

- `VITE_CMS=wordpress`.
- `VITE_WORDPRESS_API_URL` apunta a `/wp-json/wp/v2`.
- `pnpm test` pasa.
- `pnpm build` pasa.
- `/articulos` carga datos WordPress.
- `/articulos/:slug` carga datos WordPress.
- `/publicaciones` carga datos WordPress.
- `/publicaciones/:slug` carga datos WordPress.
- `/podcasts` carga datos WordPress.
- `/multimedia` carga datos WordPress.
- `/resenas` carga datos WordPress.

## Validación editorial

- Un borrador no aparece en el frontend.
- Un contenido programado no aparece antes de su fecha.
- Un contenido publicado aparece en el frontend.
- Una imagen destacada se carga desde la biblioteca de medios.
- El cliente puede editar y publicar sin tocar el repositorio.

## Corte

- Variables de entorno configuradas en el hosting del frontend.
- Build publicado.
- Cache purgada.
- Smoke test ejecutado.
- El cliente valida una publicación real.

## Rollback

- Cambiar `VITE_CMS` a `mdx`.
- Ejecutar build.
- Publicar el frontend.
- Mantener WordPress sin borrar contenido.
