# Iniciar el proyecto con WordPress

## Objetivo

Este documento explica como levantar el sitio React/Vite usando WordPress como CMS headless.

El frontend sigue viviendo en este repositorio. WordPress no reemplaza la aplicacion publica: funciona como panel editorial y expone contenido por REST API. El sitio decide que fuente usar por medio de `VITE_CMS`.

Fuentes soportadas:

- `mdx`: contenido local en `src/data`.
- `sanity`: adaptador Sanity existente.
- `wordpress`: contenido desde WordPress REST API.

Para trabajar sin depender de WordPress, use `VITE_CMS=mdx`. Para probar la migracion real, use `VITE_CMS=wordpress`.

## Requisitos

### Frontend

- Node.js compatible con Vite 8.
- `pnpm` 11.x.
- Dependencias instaladas con `pnpm install`.

Comandos principales:

```powershell
pnpm install
pnpm dev
pnpm test
pnpm build
```

### WordPress

WordPress debe estar instalado en un hosting o entorno local accesible por HTTP/HTTPS.

Plugins recomendados:

- Advanced Custom Fields.
- Custom Post Type UI, o registro equivalente de CPTs por codigo.
- Plugin de seguridad con 2FA o rate limiting para login.

Configuracion minima:

- HTTPS activo si es un entorno publico.
- REST API habilitada.
- CPTs con `show_in_rest=true`.
- ACF activo y expuesto en la REST API.
- CORS permitiendo el dominio del frontend.
- Usuario editorial con rol `Editor`.

El modelo exacto de CPTs y campos esta documentado en `docs/wordpress/content-model.md`.

## Arquitectura de arranque

El punto de seleccion de datos esta en `src/content/index.ts`.

Comportamiento:

- Si `VITE_CMS=wordpress`, el frontend usa `WordPressAdapter`.
- Si `VITE_CMS=sanity`, el frontend usa `SanityAdapter`.
- Si `VITE_CMS` esta ausente o tiene otro valor, el frontend usa `MdxAdapter`.

Esto permite desarrollar el sitio aunque WordPress aun no este cargado, y tambien permite volver temporalmente a MDX si hay un problema durante la migracion.

## Variables de entorno

Use `.env.example` como referencia.

Para desarrollo local con contenido MDX:

```dotenv
VITE_CMS=mdx
```

Para desarrollo local contra WordPress:

```dotenv
VITE_CMS=wordpress
VITE_WORDPRESS_API_URL=https://cms.example.com/wp-json/wp/v2
```

Notas importantes:

- `VITE_WORDPRESS_API_URL` debe apuntar al base path `wp/v2`.
- No use solo la URL publica del sitio WordPress.
- No agregue slash final si puede evitarlo; el adaptador lo normaliza, pero mantener el valor limpio reduce errores.
- No guarde credenciales en `.env`.
- `.env.example` debe quedar versionado; `.env` y `.env.local` son locales.

Ejemplo correcto:

```dotenv
VITE_WORDPRESS_API_URL=https://cms.midominio.com/wp-json/wp/v2
```

Ejemplos incorrectos:

```dotenv
VITE_WORDPRESS_API_URL=https://cms.midominio.com
VITE_WORDPRESS_API_URL=https://cms.midominio.com/wp-admin
```

## Configurar WordPress

### 1. Crear los Custom Post Types

Cree estos CPTs con el REST base exacto:

| Tipo | REST base | Uso |
| --- | --- | --- |
| Articulo | `articulo` | Articulos editoriales |
| Publicacion | `publicacion` | Libros, ensayos y colaboraciones |
| Podcast | `podcast` | Episodios de podcast |
| Multimedia | `multimedia` | Videos y recursos audiovisuales |
| Resena | `resena` | Resenas externas |

Cada CPT debe tener:

- `show_in_rest=true`.
- Slug estable.
- Soporte para titulo.
- Soporte para extracto cuando aplique.
- Soporte para contenido cuando aplique.
- Soporte para imagen destacada si el contenido la requiere.

### 2. Crear campos ACF

Configure los campos segun `docs/wordpress/content-model.md`.

Los nombres son sensibles porque el adaptador lee `acf` directamente. Por ejemplo, un articulo necesita `category`, `read_time`, `reads` y `tags`. Si WordPress expone `readTime` o `tiempo_lectura`, el frontend no lo va a mapear.

### 3. Confirmar que la REST API responde

Abra estos endpoints en el navegador o con una herramienta HTTP:

```text
https://cms.example.com/wp-json/wp/v2/articulo?_embed=1&per_page=100
https://cms.example.com/wp-json/wp/v2/publicacion?_embed=1&per_page=100
https://cms.example.com/wp-json/wp/v2/podcast?_embed=1&per_page=100
https://cms.example.com/wp-json/wp/v2/multimedia?_embed=1&per_page=100
https://cms.example.com/wp-json/wp/v2/resena?_embed=1&per_page=100
```

Cada endpoint debe devolver JSON. Si devuelve HTML, login, 404 o un error de permisos, el frontend no podra consumirlo.

## Iniciar el frontend con WordPress

### 1. Instalar dependencias

```powershell
pnpm install
```

### 2. Crear archivo local de entorno

Cree `.env.local` a partir de `.env.example` y configure:

```dotenv
VITE_CMS=wordpress
VITE_WORDPRESS_API_URL=https://cms.example.com/wp-json/wp/v2
```

### 3. Levantar el servidor local

```powershell
pnpm dev
```

Vite mostrara una URL local, normalmente:

```text
http://localhost:5173/
```

Abra las rutas que consumen contenido:

- `/articulos`
- `/publicaciones`
- `/podcasts`
- `/multimedia`
- `/resenas`

Tambien revise al menos una pagina de detalle:

- `/articulos/:slug`
- `/publicaciones/:slug`
- `/podcasts/:slug`
- `/multimedia/:slug`

## Validar que WordPress esta conectado

### Validacion rapida

1. Publique un articulo de prueba en WordPress.
2. Confirme que el endpoint `articulo` lo devuelve.
3. Abra `/articulos` en el frontend local.
4. Confirme que aparece el titulo publicado.
5. Abra el detalle usando el slug exacto.

### Validacion tecnica

Ejecute:

```powershell
pnpm test
pnpm build
```

Luego valide el build con WordPress:

```powershell
$env:VITE_CMS='wordpress'
$env:VITE_WORDPRESS_API_URL='https://cms.example.com/wp-json/wp/v2'
pnpm build
```

Si el build pasa, la integracion compila. Si las paginas aparecen vacias en runtime, el problema suele estar en WordPress, CORS, CPTs, slugs o campos ACF.

## Migrar contenido inicial

Antes de cargar contenido en WordPress, genere o revise el inventario local:

```powershell
node scripts/wordpress/build-content-inventory.mjs
```

El archivo resultante queda en:

```text
docs/wordpress/content-inventory.json
```

Use ese inventario para comparar:

- Conteo de articulos.
- Conteo de publicaciones.
- Conteo de podcasts.
- Conteo de multimedia.
- Slugs existentes.
- Titulos y fechas principales.

Los slugs deben conservarse. Cambiar slugs rompe enlaces publicos y puede afectar SEO.

## Flujo editorial despues del arranque

El cliente debe trabajar desde WordPress Admin:

1. Crear o editar contenido.
2. Completar titulo, slug, resumen, cuerpo y campos ACF.
3. Guardar como borrador.
4. Revisar.
5. Publicar o programar.
6. Validar la pagina publica.

La guia completa para el cliente esta en `docs/wordpress/editorial-guide.md`.

## Preparar publicacion en hosting

En el hosting del frontend configure:

```dotenv
VITE_CMS=wordpress
VITE_WORDPRESS_API_URL=https://cms.example.com/wp-json/wp/v2
```

Luego ejecute el build de produccion:

```powershell
pnpm build
```

Antes de publicar, revise `docs/wordpress/migration-checklist.md`.

No active WordPress en produccion hasta confirmar:

- CPTs visibles por REST.
- ACF devolviendo los nombres correctos.
- CORS configurado para el dominio final.
- Contenido migrado con slugs correctos.
- `pnpm test` pasa.
- `pnpm build` pasa.
- Listas y detalles cargan datos reales.

## Rollback

Si WordPress falla despues de activar la migracion, cambie temporalmente:

```dotenv
VITE_CMS=mdx
```

Despues ejecute:

```powershell
pnpm build
```

Publique ese build para volver al contenido local mientras se corrige WordPress. No borre el contenido de WordPress durante el rollback.

## Problemas frecuentes

### Las paginas cargan vacias

Causas probables:

- `VITE_CMS` no esta en `wordpress`.
- `VITE_WORDPRESS_API_URL` no apunta a `/wp-json/wp/v2`.
- El CPT no tiene `show_in_rest=true`.
- El endpoint devuelve un error.
- El contenido esta como borrador o programado.

### Los campos aparecen vacios

Causas probables:

- El nombre ACF no coincide con el esperado.
- ACF no esta expuesto en REST.
- El campo esta asociado a otro CPT.
- El valor esta vacio en WordPress.

### El detalle devuelve 404 o pantalla sin contenido

Causas probables:

- El slug de WordPress no coincide con el slug anterior.
- El post no esta publicado.
- El frontend esta consultando otra fuente por `VITE_CMS`.

### Hay error de CORS

Configure WordPress para permitir el origen del frontend. En produccion no use `*` si en el futuro se agregan credenciales, cookies o rutas privadas.

### El build pasa pero no hay datos reales

El build solo confirma que el codigo compila. La carga real depende de que la API de WordPress responda correctamente en runtime.

## Orden recomendado de trabajo

1. Levantar el frontend con `VITE_CMS=mdx`.
2. Configurar CPTs y ACF en WordPress.
3. Confirmar endpoints REST manualmente.
4. Cambiar a `VITE_CMS=wordpress` localmente.
5. Probar listas y detalles.
6. Migrar contenido usando el inventario.
7. Ejecutar `pnpm test` y `pnpm build`.
8. Revisar `docs/wordpress/migration-checklist.md`.
9. Configurar variables en hosting.
10. Publicar y hacer smoke test.
