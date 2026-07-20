# Checklist para verificar WordPress Docker y el puerto correcto

Usa este checklist cuando el frontend no pueda leer WordPress o cuando aparezca `ERR_CONNECTION_REFUSED` o CORS en el navegador.

## Lo que este setup espera

- Repo Docker: `D:\GitHub\wordpress-docker-local-dev`
- WordPress local: `http://localhost:18000`
- REST API local: `http://localhost:18000/wp-json/wp/v2`
- Frontend local: `http://localhost:5173`
- Frontend dev proxy: `/wp-json` -> `http://localhost:18000`

Si ves `18100` en alguna configuracion local, esa ruta esta desactualizada para este stack.

## Paso a paso

### 1. Entra al repo correcto

```powershell
cd D:\GitHub\wordpress-docker-local-dev
```

Verifica que estas en el proyecto del CMS, no en el frontend.

### 2. Levanta el stack

```powershell
docker compose up -d
```

Lo normal es que esto arranque:

- `wordpress`
- `db`
- `phpmyadmin`
- `mailpit`

### 3. Comprueba que el contenedor esta arriba

```powershell
docker compose ps
```

Busca estas dos cosas:

- que `wordpress` aparezca como `Up`
- que el mapeo de puertos muestre `0.0.0.0:18000->80/tcp`

Si no aparece `Up`, el problema es el contenedor.

Si aparece `Up` pero no hay `18000->80`, el problema es el mapeo de puertos.

### 4. Confirma el puerto publicado por Docker

```powershell
docker compose port wordpress 80
```

El resultado esperado debe apuntar a `18000`.

Si devuelve otro puerto, ese es el que debes usar en el navegador y en el frontend.

### 5. Prueba el sitio en el navegador

Abre:

```text
http://localhost:18000
```

Resultado esperado:

- WordPress instalado
- asistente de instalacion
- o la pagina del sitio

Si el navegador dice `connection refused`, el servicio no esta escuchando o el puerto no esta publicado.

### 6. Prueba la REST API

Abre:

```text
http://localhost:18000/wp-json/wp/v2
```

Resultado esperado:

- JSON de WordPress
- o respuesta REST valida

Si aqui tambien falla, el problema sigue siendo el CMS o el puerto, no React.

### 7. Si el frontend sigue marcando CORS, revisa su configuracion

En el frontend deben cumplirse estas dos cosas:

- `.env.local` debe tener `VITE_CMS=wordpress`
- `.env.local` debe tener `VITE_WORDPRESS_API_URL=/wp-json/wp/v2`

Ademas, `vite.config.ts` debe proxyear `/wp-json` hacia `http://localhost:18000`.

Archivos de referencia:

- [`.env.local`](../../.env.local)
- [vite.config.ts](../../vite.config.ts)

### 8. Reinicia el frontend despues de cualquier cambio

```powershell
pnpm dev
```

Vite solo toma la configuracion nueva al reiniciar el servidor.

### 9. Mira logs si el contenedor no responde

```powershell
docker compose logs wordpress --tail 50
```

Si WordPress no arranca, revisa tambien:

- `db`
- `phpmyadmin`
- `mailpit`

## Como interpretar el fallo

### `ERR_CONNECTION_REFUSED`

- el puerto no esta escuchando
- el contenedor no esta arriba
- el mapeo de puertos es incorrecto

### `No 'Access-Control-Allow-Origin' header`

- el navegador esta hablando cross-origin
- el frontend no esta usando el proxy de Vite
- `pnpm dev` no fue reiniciado

### `401` o `403`

- la conexion llego a WordPress
- el problema ya no es el puerto
- el problema es autenticacion, permisos o reglas del servidor

### `404`

- WordPress responde
- el endpoint o el slug no existe
- el CPT o la ruta REST no coincide

## Regla corta

Si quieres saber si el contenedor realmente esta bien, no basta con ver `Up`.

Tienes que confirmar estas tres capas:

1. `docker compose ps` muestra `Up`
2. `docker compose port wordpress 80` muestra `18000`
3. `http://localhost:18000/wp-json/wp/v2` responde

Si esas tres pasan, el problema ya no es Docker ni el puerto.
