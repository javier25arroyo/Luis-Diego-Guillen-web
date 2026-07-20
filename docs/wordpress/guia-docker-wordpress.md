# Guía rápida para levantar WordPress con Docker

Esta guía sirve para arrancar el CMS local de WordPress de este proyecto y empezar a cargar contenido sin tocar todavía el frontend.

## Qué vas a levantar

Con el stack de Docker de este repo vas a tener:

- WordPress para administrar contenido;
- MySQL para guardar la base de datos;
- phpMyAdmin para revisar la base de datos;
- Mailpit para capturar correos de prueba.

## Requisitos previos

Antes de empezar necesitas tener instalado:

- Docker Desktop o Docker Engine con Docker Compose;
- Node.js y pnpm si también vas a correr el frontend luego;
- acceso a este repositorio clonado en tu máquina.

## Paso 1: crear el archivo de entorno del CMS

Desde la raíz del proyecto, copia la plantilla de variables de Docker:

```powershell
Copy-Item .env.wordpress.example .env.wordpress
```

Ese archivo guarda los puertos y credenciales del stack local. No hace falta editarlo para el primer arranque, salvo que tengas un conflicto de puertos.

## Paso 2: revisar los puertos locales

Por defecto el stack usa estos accesos:

- WordPress: `http://localhost:18100`
- phpMyAdmin: `http://localhost:18180`
- Mailpit: `http://localhost:18125`

Si alguno de esos puertos ya está ocupado, cambia los valores en `.env.wordpress` antes de iniciar los contenedores.

## Paso 3: levantar los contenedores

Arranca el stack con este comando:

```powershell
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml up -d
```

Eso va a construir la imagen de WordPress, levantar MySQL y dejar el CMS corriendo en segundo plano.

## Paso 4: comprobar que todo quedó arriba

Revisa el estado de los contenedores:

```powershell
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml ps
```

Debes ver los servicios `wordpress`, `db`, `phpmyadmin` y `mailpit` en estado activo.

Si WordPress todavía no responde, espera un poco más. MySQL tarda unos segundos en pasar el healthcheck.

## Paso 5: abrir WordPress en el navegador

Entra a:

`http://localhost:18100`

La primera vez WordPress te va a pedir completar el asistente inicial:

- idioma;
- título del sitio;
- usuario administrador;
- contraseña;
- correo del administrador.

Guarda esos datos porque los vas a usar para entrar a `/wp-admin`.

## Paso 6: entrar al panel de administración

Abre:

`http://localhost:18100/wp-admin`

Desde ahí podrás:

- instalar plugins;
- crear entradas o tipos de contenido;
- subir imágenes;
- configurar los campos que necesita el proyecto.

## Paso 7: confirmar la base de datos

Si quieres revisar que MySQL quedó bien, abre phpMyAdmin:

`http://localhost:18180`

Usa estas credenciales locales por defecto:

- usuario: `root`
- contraseña: `root`

Si cambiaste el archivo `.env.wordpress`, usa los valores que dejaste allí.

## Paso 8: validar el correo de prueba

Si WordPress o algún plugin envía correos, revisa Mailpit en:

`http://localhost:18125`

Ahí se capturan los mensajes de desarrollo sin mandarlos realmente a internet.

## Paso 9: entrar a WordPress por primera vez como CMS del proyecto

Una vez que el panel ya abre, el orden recomendado es este:

1. Instala los plugins que pide el proyecto.
2. Crea los Custom Post Types.
3. Crea los campos personalizados.
4. Publica un contenido de prueba.
5. Verifica que la API REST responda.

La estructura de contenido que espera el proyecto está documentada en [content model](content-model.md).

## Paso 10: probar la API REST

Cuando ya haya contenido publicado, abre en el navegador una URL como esta:

```text
http://localhost:18100/wp-json/wp/v2/articulo
```

Si todo está bien, deberías ver JSON. Si ves HTML, login o un error 404, todavía falta configurar el tipo de contenido o su exposición por REST.

## Paso 11: conectar el frontend después

Cuando WordPress ya esté listo, el frontend debe apuntar a la API con estas variables:

```dotenv
VITE_CMS=wordpress
VITE_WORDPRESS_API_URL=http://localhost:18100/wp-json/wp/v2
```

Después levantas el frontend con:

```powershell
pnpm dev
```

## Comandos útiles

Apagar el stack sin borrar datos:

```powershell
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml down
```

Apagar y borrar base de datos, si quieres empezar de cero:

```powershell
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml down -v
```

Ver la versión de WordPress con WP-CLI:

```powershell
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml run --rm wpcli wp core version
```

## Si algo falla

- Si el navegador no abre WordPress, revisa que el contenedor esté arriba con `ps`.
- Si MySQL no termina de arrancar, espera el healthcheck y vuelve a probar.
- Si hay conflicto de puertos, cambia los valores en `.env.wordpress`.
- Si quieres empezar limpio, usa `down -v` y vuelve a levantar el stack.

## Ruta recomendada para empezar hoy

Si vas totalmente desde cero, sigue este orden:

1. Copia `.env.wordpress.example` a `.env.wordpress`.
2. Levanta el stack con Docker Compose.
3. Abre WordPress en el navegador.
4. Crea tu usuario admin.
5. Entra a `/wp-admin`.
6. Instala los plugins necesarios.
7. Crea un contenido de prueba.
8. Revisa la REST API.
9. Conecta el frontend.
