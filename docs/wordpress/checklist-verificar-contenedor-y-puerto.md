# Checklist para verificar WordPress Docker y el puerto correcto

Usa este checklist cuando el frontend no pueda leer WordPress o cuando
aparezca `ERR_CONNECTION_REFUSED` en el navegador o en las llamadas del
servidor de Astro.

> Este documento reemplaza una versión anterior escrita para un stack
> distinto (repo externo `wordpress-docker-local-dev`, puerto `18000`, proxy
> de Vite). Ese stack ya no existe en este proyecto: el CMS local vive en
> `docker-compose.wordpress.yml`, dentro de este mismo repositorio.

## Lo que este setup espera

- Stack Docker: `docker-compose.wordpress.yml`, en la raíz de este repo.
- Variables: `.env.wordpress` (copiar de `.env.wordpress.example`).
- WordPress local: `http://localhost:18100` por defecto
  (`WORDPRESS_PROJECT_PORT` en `.env.wordpress.example` — cámbialo ahí si lo
  necesitas, no en el navegador).
- REST API local: `http://localhost:18100/wp-json/wp/v2`.
- Frontend local: `http://localhost:4321` (puerto por defecto del dev server
  de Astro).
- **No hay proxy de desarrollo.** El frontend es Astro con SSR
  (`output: 'server'`, ver `astro.config.mjs`): la consulta a WordPress
  ocurre en el servidor de Astro, no en el navegador, y `vite.config.ts` no
  existe en este proyecto. `VITE_WORDPRESS_API_URL` debe ser una URL
  absoluta que apunte directo al puerto de WordPress — ver
  `MIGRATION_ASTRO.md`.

Si ves `18000`, `wordpress-docker-local-dev`, `vite.config.ts`, `.env.local`
con una ruta relativa activando un proxy, o el puerto `5173`, esa
información corresponde al stack anterior (React + Vite) y ya no aplica.

## Paso a paso

### 1. Confirma que estás en la raíz de este repo

```bash
ls docker-compose.wordpress.yml .env.wordpress.example
```

Ambos archivos deben existir en el directorio actual.

### 2. Prepara las variables de entorno (solo la primera vez)

```bash
cp .env.wordpress.example .env.wordpress
```

Revisa al menos `WORDPRESS_PROJECT_PORT` (18100 por defecto) si ese puerto
ya está en uso por otro proyecto en tu máquina.

### 3. Levanta el stack

```bash
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml up -d --build
```

Debe arrancar: `wordpress`, `db`, `phpmyadmin`, `mailpit` (y `wpcli`, que se
ejecuta bajo demanda, no como servicio persistente).

### 4. Comprueba que el contenedor está arriba

```bash
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml ps
```

Busca estas dos cosas:

- que `wordpress` aparezca como `Up`.
- que el mapeo de puertos muestre `0.0.0.0:18100->80/tcp` (o el puerto que
  hayas configurado en `WORDPRESS_PROJECT_PORT`).

Si no aparece `Up`, el problema es el contenedor. Si aparece `Up` pero no
hay `->80/tcp`, el problema es el mapeo de puertos.

### 5. Confirma el puerto publicado por Docker

```bash
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml port wordpress 80
```

El resultado debe coincidir con `WORDPRESS_PROJECT_PORT` de tu
`.env.wordpress`. Si devuelve otro puerto, ese es el que debes usar en el
navegador y en `VITE_WORDPRESS_API_URL`.

### 6. Prueba el sitio en el navegador

Abre `http://localhost:18100` (ajusta el puerto si cambiaste el default).
Resultado esperado: WordPress instalado, el asistente de instalación, o la
página del sitio.

Si el navegador dice `connection refused`, el servicio no está escuchando o
el puerto no está publicado — vuelve al paso 4.

### 7. Prueba la REST API

Abre `http://localhost:18100/wp-json/wp/v2`. Resultado esperado: JSON de
WordPress. Si aquí también falla, el problema sigue siendo el CMS o el
puerto, no el frontend.

### 8. Si el frontend no muestra datos de WordPress, revisa su configuración

En el archivo de entorno que use tu sesión de desarrollo (`.env` o
`.env.local`, según cómo lo estés cargando) deben cumplirse estas dos cosas:

```env
VITE_CMS=wordpress
VITE_WORDPRESS_API_URL=http://localhost:18100/wp-json/wp/v2
```

La URL debe ser **absoluta** — una ruta relativa como `/wp-json/wp/v2` solo
funciona detrás del proxy `/wp-json/*` que sirve el propio Worker en
producción (ver `DEPLOY_CLOUDFLARE.md`), no en `astro dev`.

### 9. Reinicia el frontend después de cualquier cambio de variables

```bash
pnpm dev
```

Astro solo toma la configuración nueva al reiniciar el servidor.

### 10. Mira logs si el contenedor no responde

```bash
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml logs wordpress --tail 50
```

Si WordPress no arranca, revisa también los logs de `db`.

## Cómo interpretar el fallo

### `ERR_CONNECTION_REFUSED` / `fetch failed` en el servidor de Astro

- el puerto no está escuchando.
- el contenedor no está arriba.
- el mapeo de puertos es incorrecto, o `VITE_WORDPRESS_API_URL` apunta a un
  puerto distinto al publicado.

### `401` o `403`

- la conexión llegó a WordPress.
- el problema ya no es el puerto — es autenticación, permisos o reglas del
  servidor.

### `404` en una ruta REST

- WordPress responde.
- el endpoint o el slug no existe, o el CPT no coincide con lo esperado por
  el adaptador (`src/cms/adapters/wordpress.ts`) — ver
  `docs/wordpress/content-model.md`.

## Regla corta

Si quieres saber si el contenedor realmente está bien, no basta con ver
`Up`. Confirma estas tres capas:

1. `docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml ps` muestra `Up`.
2. El puerto publicado coincide con `WORDPRESS_PROJECT_PORT`.
3. `http://localhost:<puerto>/wp-json/wp/v2` responde.

Si esas tres pasan, el problema ya no es Docker ni el puerto — revisa la
variable `VITE_WORDPRESS_API_URL` del frontend (paso 8).

## Referencias

- Guía completa de conexión: `docs/guia-wordpress-hostgator.md`
- Variables del stack local: `.env.wordpress.example`
- Migración a Astro (por qué ya no hay proxy de Vite): `MIGRATION_ASTRO.md`
