# WordPress Headless Migration Checklist

## Antes de cargar contenido

- WordPress tiene HTTPS activo.
- Los CPTs existen y tienen `show_in_rest=true`.
- ACF esta activo.
- Los grupos ACF estan asociados al CPT correcto.
- El usuario del cliente tiene rol `Editor`.
- XML-RPC esta deshabilitado si no se necesita.
- Login tiene 2FA o rate limiting.
- CORS permite solo el dominio del frontend.
- El frontend no usa sinks HTML inseguros para texto remoto.

## Carga de contenido

- Articulos migrados.
- Publicaciones migradas.
- Podcasts migrados.
- Multimedia migrada.
- Resenas migradas.
- Slugs comparados contra `docs/wordpress/content-inventory.json`.

## Validacion tecnica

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

## Validacion editorial

- Un borrador no aparece en el frontend.
- Una publicacion programada no aparece antes de fecha.
- Una publicacion publicada aparece en el frontend.
- Una imagen destacada se carga desde WordPress Media Library.
- El cliente puede editar y publicar sin tocar el repositorio.

## Corte

- Variables de entorno configuradas en hosting frontend.
- Build publicado.
- Cache purgada.
- Smoke test ejecutado.
- Cliente valida una publicacion real.

## Rollback

- Cambiar `VITE_CMS` a `mdx`.
- Ejecutar build.
- Publicar frontend.
- Mantener WordPress sin borrar contenido.
