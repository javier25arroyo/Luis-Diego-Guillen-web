# Iniciar este proyecto con WordPress

> **Documento parcialmente desactualizado.** Esta guia se escribio cuando el
> frontend era una SPA de React + Vite. El proyecto migro a **Astro con SSR**
> (ver `MIGRATION_ASTRO.md`) y el stack local de Docker cambio de repositorio
> y de puertos. La explicacion conceptual (que es un CMS headless, que rol
> cumple WordPress aqui, orden de carga de contenido, roles editoriales)
> sigue siendo valida. Lo que **no** es valido si lo sigues literalmente:
>
> - Cualquier mencion a "React", "React y Vite" o `vite.config.ts`: el
>   frontend es Astro. Ver `MIGRATION_ASTRO.md`.
> - `.env.local` como archivo de configuracion del frontend: usa `.env` o el
>   mecanismo de variables de tu entorno de desarrollo/CI; ver `.env.example`.
> - El puerto `5173` para el frontend: el dev server de Astro usa `4321` por
>   defecto.
> - El repositorio externo `wordpress-docker-local-dev` y el puerto `18000`:
>   el CMS local vive en `docker-compose.wordpress.yml`, dentro de este mismo
>   repo, con puerto `18100` por defecto (`.env.wordpress.example`).
> - Cualquier proxy de Vite hacia WordPress: en SSR, Astro consulta
>   `VITE_WORDPRESS_API_URL` directamente como URL absoluta; el proxy
>   same-origin real es `src/pages/wp-json/[...path].ts`.
>
> Para los comandos y la configuracion vigentes, usa
> `docs/guia-wordpress-hostgator.md` (local, produccion y checklist de
> campos) y `docs/wordpress/checklist-verificar-contenedor-y-puerto.md`
> (diagnostico de Docker/puertos). Esta guia queda como introduccion
> conceptual, no como referencia de comandos.

## Para quien es esta guia

Esta guia esta pensada para alguien que:

- no conoce WordPress;
- no ha trabajado antes con un CMS headless;
- necesita entender que hace WordPress dentro de este proyecto;
- quiere poder levantar el sitio localmente sin romper nada.

La idea no es solo decirte que comandos correr, sino ayudarte a entender que estas haciendo y por que.

## Que es WordPress y que papel cumple aqui

WordPress es un sistema para administrar contenido: paginas, articulos, imagenes y otros tipos de publicaciones.

En un sitio WordPress tradicional, WordPress hace dos cosas:

1. Guarda y administra el contenido.
2. Renderiza el sitio publico que ve el visitante.

En este proyecto no trabaja asi.

Aqui WordPress se usa como **CMS headless**. Eso significa:

- WordPress sirve como panel de administracion para el cliente.
- El contenido se guarda en WordPress.
- WordPress expone ese contenido por API.
- El sitio publico lo sigue renderizando este frontend hecho con React y Vite.

En otras palabras:

- **WordPress no reemplaza esta aplicacion**.
- **WordPress alimenta esta aplicacion con contenido**.

## Que hace este repositorio

Este repositorio contiene el frontend del sitio.

Su responsabilidad es:

- mostrar la pagina de inicio;
- renderizar articulos, publicaciones, podcasts, multimedia y resenas;
- decidir desde donde leer el contenido;
- pintar el contenido que llegue desde archivos locales o desde WordPress.

La decision de que fuente usar se hace con una variable de entorno.

Hoy el codigo real funciona asi:

- si `VITE_CMS=mdx`, el contenido sale de archivos locales dentro de `src/data`;
- si `VITE_CMS=wordpress`, el contenido sale de WordPress REST API.

Eso esta conectado en [src/content/index.ts](/D:/GitHub/Trabajo.Freelance/WebSite%20-%20t%C3%ADo%20Diego/src/content/index.ts:1).

## Idea mental simple antes de empezar

Piensa en el proyecto como dos piezas separadas:

1. **Frontend**
   Este repositorio. Se ejecuta con `pnpm dev`.

2. **CMS**
   Una instalacion de WordPress, local o remota, que responde por HTTP/HTTPS.

El flujo final es este:

1. El editor entra a WordPress Admin.
2. Crea o edita contenido.
3. WordPress lo expone por REST API.
4. Este frontend consulta esa API.
5. El visitante ve el contenido ya renderizado en el sitio.

## Lo primero que necesitas entender

Antes de conectar WordPress, conviene separar tres escenarios:

### Escenario 1: solo quiero comprobar que el frontend funciona

Usa `VITE_CMS=mdx`.

Eso hace que el sitio lea contenido local de ejemplo y te permite confirmar que:

- el proyecto instala;
- el servidor local levanta;
- las rutas funcionan;
- el problema no es del frontend.

Este es el mejor punto de inicio si vienes totalmente desde cero.

### Escenario 2: ya tengo WordPress y quiero conectarlo

Usa `VITE_CMS=wordpress` y configura `VITE_WORDPRESS_API_URL`.

Este escenario sirve cuando ya existe una instalacion WordPress con los tipos de contenido y campos necesarios.

### Escenario 3: todavia no tengo WordPress listo

Primero levanta el frontend con `mdx`, despues prepara WordPress y al final cambias a `wordpress`.

Ese es el orden recomendado para este proyecto.

## Resumen rapido del flujo recomendado

1. Instalar dependencias del frontend.
2. Levantar el frontend con contenido local `mdx`.
3. Confirmar que el sitio abre bien.
4. Preparar WordPress como CMS headless.
5. Crear los tipos de contenido y campos.
6. Verificar que la API REST responde.
7. Cambiar el frontend a `VITE_CMS=wordpress`.
8. Validar listas, detalles y slugs.

## Parte 1: requisitos previos

### Requisitos del frontend

Necesitas:

- Node.js compatible con Vite 8;
- `pnpm` 11.x;
- acceso a este repositorio.

Los scripts principales del proyecto estan en [package.json](/D:/GitHub/Trabajo.Freelance/WebSite%20-%20t%C3%ADo%20Diego/package.json:1):

```json
"dev": "vite",
"build": "tsc -b && vite build",
"preview": "vite preview",
"test": "vitest run"
```

### Requisitos de WordPress

Necesitas una instalacion de WordPress accesible por navegador o por URL, por ejemplo:

- en un hosting;
- en un subdominio como `cms.midominio.com`;
- en local, usando el stack Docker incluido en este repositorio.

Para este proyecto, WordPress debe permitir:

- crear Custom Post Types;
- agregar campos personalizados con ACF;
- exponer contenido por REST API;
- permitir acceso desde el dominio del frontend por CORS.

## Parte 1.1: levantar WordPress local aislado con Docker

Este repositorio incluye un stack local de WordPress pensado solo para desarrollo del CMS headless. Esta separado del frontend Vite y usa un namespace Docker propio para evitar choques con otros proyectos.

Archivos principales:

- `docker-compose.wordpress.yml`
- `Dockerfile.wordpress`
- `.env.wordpress.example`
- `wordpress-config/`

### 1. Crea el archivo local de configuracion del CMS

Desde la raiz del repo:

```powershell
Copy-Item .env.wordpress.example .env.wordpress
```

El archivo `.env.wordpress` no se versiona. Ahi viven los puertos y credenciales locales de WordPress/MySQL.

### 2. Levanta WordPress, MySQL, phpMyAdmin y Mailpit

```powershell
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml up -d
```

URLs locales por defecto:

- WordPress: `http://localhost:18100`
- phpMyAdmin: `http://localhost:18180`
- Mailpit: `http://localhost:18125`

El proyecto Compose por defecto es `tio_diego_wordpress`, asi que Docker crea contenedores, red y volumen separados de otros repositorios.

### 3. Conecta el frontend a este WordPress local

Cuando WordPress ya este instalado y los CPTs respondan por REST, configura `.env.local` asi:

```dotenv
VITE_CMS=wordpress
VITE_WORDPRESS_API_URL=/wp-json/wp/v2
```

Luego levanta el frontend:

```powershell
pnpm dev
```

Ese valor funciona porque Vite hace proxy de `/wp-json` hacia `http://localhost:18000`, que es el puerto expuesto por el stack local de `wordpress-docker-local-dev`.

### 4. Comandos utiles del CMS local

WP-CLI:

```powershell
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml run --rm wpcli wp core version
```

Apagar sin borrar datos:

```powershell
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml down
```

Reinicio completo, borrando la base local:

```powershell
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml down -v
```

## Parte 2: primer arranque recomendado, sin WordPress todavia

Si no conoces el proyecto ni WordPress, empieza por aqui.

### 1. Instala dependencias

Desde la raiz del repo:

```powershell
pnpm install
```

### 2. Revisa la referencia de variables de entorno

El archivo [\.env.example](/D:/GitHub/Trabajo.Freelance/WebSite%20-%20t%C3%ADo%20Diego/.env.example:1) ya trae la base:

```dotenv
VITE_CMS=mdx
VITE_WORDPRESS_API_URL=/wp-json/wp/v2
```

### 3. Crea tu archivo local de entorno

Crea un `.env.local` en la raiz del proyecto.

Para el primer arranque usa:

```dotenv
VITE_CMS=mdx
```

Con eso le dices al proyecto:

"No busques WordPress todavia. Usa el contenido local de prueba."

### 4. Levanta el frontend

```powershell
pnpm dev
```

Normalmente Vite te mostrara una URL parecida a:

```text
http://localhost:5173/
```

### 5. Que deberias comprobar

Abre algunas rutas y confirma que cargan:

- `/`
- `/articulos`
- `/publicaciones`
- `/podcasts`
- `/multimedia`
- `/resenas`

Si todo eso funciona con `mdx`, ya sabes que:

- el frontend esta bien instalado;
- Vite funciona;
- el problema, si luego aparece, probablemente estara del lado de WordPress o de la integracion.

## Parte 3: como pensar WordPress en este proyecto

Antes de configurarlo, conviene entender varias palabras comunes.

### WordPress Admin

Es el panel donde el cliente entra a crear y editar contenido.

### REST API

Es la forma en que este frontend consulta a WordPress.

En este proyecto no se consume HTML de WordPress. Se consume **JSON** desde endpoints como:

```text
https://cms.example.com/wp-json/wp/v2/articulo?_embed=1&per_page=100
```

### Custom Post Types o CPTs

Son tipos de contenido personalizados.

Aqui no basta con las entradas tradicionales de WordPress. El proyecto necesita tipos concretos como:

- `articulo`
- `publicacion`
- `podcast`
- `multimedia`
- `resena`

### ACF

ACF significa Advanced Custom Fields.

Sirve para agregar campos extra a cada tipo de contenido. Por ejemplo:

- categoria;
- tiempo de lectura;
- numero de paginas;
- editorial;
- fuente externa;
- duracion.

Sin esos campos, el frontend no va a poder pintar correctamente varias partes del sitio.

## Parte 4: preparar WordPress como CMS headless

Esta es la parte que normalmente confunde mas al inicio.

No necesitas convertirte en experto de WordPress para usar este proyecto, pero si necesitas dejar bien estos elementos.

### 1. Tener una instalacion WordPress operativa

Debes poder:

- abrir el sitio WordPress;
- entrar a `/wp-admin`;
- iniciar sesion;
- instalar plugins;
- crear contenido.

### 2. Instalar los plugins recomendados

Base recomendada:

- Advanced Custom Fields;
- Custom Post Type UI, o un mecanismo equivalente por codigo;
- algun plugin de seguridad con 2FA o rate limiting para login.

### 3. Crear los tipos de contenido

El proyecto espera exactamente estos REST bases:

| Tipo | REST base | Uso |
| --- | --- | --- |
| Articulo | `articulo` | Articulos editoriales |
| Publicacion | `publicacion` | Libros, ensayos y colaboraciones |
| Podcast | `podcast` | Episodios de podcast |
| Multimedia | `multimedia` | Videos y recursos audiovisuales |
| Resena | `resena` | Resenas externas |

Cada uno debe exponer REST con `show_in_rest=true`.

Si el REST base cambia, por ejemplo de `articulo` a `articulos`, el frontend no encontrara la informacion esperada.

### 4. Crear los campos ACF

El detalle completo esta en [docs/wordpress/content-model.md](/D:/GitHub/Trabajo.Freelance/WebSite%20-%20t%C3%ADo%20Diego/docs/wordpress/content-model.md:1).

La idea importante aqui es esta:

- los nombres de campo importan;
- no basta con que el campo "se parezca";
- el frontend lee nombres concretos.

Ejemplo:

Si el frontend espera `read_time`, no sirve crear `readTime` o `tiempo_lectura`.

### 5. Confirmar que ACF tambien se expone por REST

No solo necesitas crear los campos.

Tambien necesitas confirmar que cuando consultas un contenido por API, la respuesta incluye la seccion `acf`.

Si no aparece, el frontend recibira la entrada, pero varios datos saldran vacios.

### 6. Configurar CORS

WordPress debe permitir solicitudes desde el dominio donde corre este frontend.

En desarrollo puede ser algo como:

```text
http://localhost:5173
```

En produccion debe ser el dominio final del sitio.

Si CORS no esta bien configurado, el navegador bloqueara la consulta aunque la URL exista.

## Parte 5: verificar la API antes de conectar el frontend

Este paso ahorra mucho tiempo.

Antes de tocar `VITE_CMS=wordpress`, revisa que WordPress realmente responda.

Prueba en navegador o herramienta HTTP estas URLs:

```text
https://cms.example.com/wp-json/wp/v2/articulo?_embed=1&per_page=100
https://cms.example.com/wp-json/wp/v2/publicacion?_embed=1&per_page=100
https://cms.example.com/wp-json/wp/v2/podcast?_embed=1&per_page=100
https://cms.example.com/wp-json/wp/v2/multimedia?_embed=1&per_page=100
https://cms.example.com/wp-json/wp/v2/resena?_embed=1&per_page=100
```

### Que deberias ver

Deberias ver JSON.

### Que seria mala senal

Algo esta mal si ves:

- HTML;
- login;
- `404`;
- `401`;
- `403`;
- respuestas vacias cuando ya publicaste contenido.

## Parte 6: conectar este frontend con WordPress

Cuando WordPress ya responda bien, ahora si pasamos al frontend.

### 1. Configura `.env.local`

Usa:

```dotenv
VITE_CMS=wordpress
VITE_WORDPRESS_API_URL=/wp-json/wp/v2
```

### 2. Que significa cada variable

#### `VITE_CMS=wordpress`

Le dice al proyecto:

"Deja de leer los archivos MDX locales y usa el adaptador de WordPress."

#### `VITE_WORDPRESS_API_URL`

Es la base de la API.

Debe apuntar al path `wp/v2`, no al home de WordPress y no a `wp-admin`.

Correcto para este proyecto en desarrollo local:

```dotenv
VITE_WORDPRESS_API_URL=/wp-json/wp/v2
```

Incorrecto:

```dotenv
VITE_WORDPRESS_API_URL=https://cms.midominio.com
VITE_WORDPRESS_API_URL=https://cms.midominio.com/wp-admin
```

Si en produccion el frontend y WordPress viven en dominios distintos, ahi si necesitas una URL absoluta y CORS correcto en el servidor de WordPress o del reverse proxy.

### 3. Levanta de nuevo el frontend

```powershell
pnpm dev
```

### 4. Rutas que deberias revisar primero

- `/articulos`
- `/publicaciones`
- `/podcasts`
- `/multimedia`
- `/resenas`

Despues revisa al menos un detalle por slug:

- `/articulos/:slug`
- `/publicaciones/:slug`
- `/podcasts/:slug`
- `/multimedia/:slug`

## Parte 7: como validar que de verdad ya quedo conectado

No te quedes solo con que "el proyecto levanto".

Hay varias capas que conviene validar.

### Validacion 1: contenido visible

1. Publica un contenido de prueba en WordPress.
2. Confirma que el endpoint REST lo devuelve.
3. Abre la ruta correspondiente en el frontend.
4. Busca ese contenido por titulo.
5. Entra al detalle con el slug correcto.

### Validacion 2: slugs

Los slugs deben mantenerse estables.

Si cambias slugs durante la migracion:

- puedes romper enlaces;
- puedes afectar SEO;
- puedes generar detalles vacios o 404 funcionales.

### Validacion 3: tests y build

Ejecuta:

```powershell
pnpm test
pnpm build
```

Esto no prueba toda la conectividad en tiempo real, pero si confirma que:

- el proyecto sigue compilando;
- los tests actuales siguen pasando;
- no rompiste el frontend mientras configurabas la integracion.

## Parte 8: inventario de contenido antes de migrar

Este repo ya trae una utilidad para ayudarte a comparar el contenido actual.

Ejecuta:

```powershell
node scripts/wordpress/build-content-inventory.mjs
```

Eso genera o actualiza:

[docs/wordpress/content-inventory.json](/D:/GitHub/Trabajo.Freelance/WebSite%20-%20t%C3%ADo%20Diego/docs/wordpress/content-inventory.json:1)

Ese archivo te sirve para revisar:

- cuantos articulos existen;
- cuantos podcasts existen;
- cuantos items multimedia existen;
- cuantos slugs debes conservar;
- que titulos y fechas deberian migrarse.

## Parte 9: como debe trabajar el cliente despues

Una vez que WordPress quede integrado, el flujo editorial ideal es:

1. El cliente entra a WordPress Admin.
2. Crea o edita contenido.
3. Completa titulo, slug, resumen, cuerpo y campos ACF.
4. Sube imagen destacada si aplica.
5. Guarda borrador.
6. Revisa.
7. Publica o programa.
8. Valida el resultado en el sitio.

La version corta de ese flujo esta en [docs/wordpress/editorial-guide.md](/D:/GitHub/Trabajo.Freelance/WebSite%20-%20t%C3%ADo%20Diego/docs/wordpress/editorial-guide.md:1).

## Parte 10: problemas frecuentes explicados simple

### Problema: el frontend abre, pero las listas salen vacias

Revisa:

- `VITE_CMS` realmente esta en `wordpress`;
- `VITE_WORDPRESS_API_URL` apunta a `/wp-json/wp/v2`;
- el CPT tiene `show_in_rest=true`;
- el contenido esta publicado y no en borrador;
- el endpoint devuelve JSON real.

### Problema: aparece el titulo, pero faltan datos secundarios

Seguramente falla una de estas:

- ACF no esta activo;
- ACF no se expone por REST;
- el campo tiene otro nombre;
- el campo esta vacio;
- el grupo ACF se asigno al CPT equivocado.

### Problema: el detalle por slug no encuentra el contenido

Suele pasar por:

- slug distinto al esperado;
- contenido sin publicar;
- contenido cargado en otro CPT;
- frontend apuntando a otra fuente por configuracion.

### Problema: el navegador habla de CORS

Eso casi siempre significa:

- WordPress si responde;
- pero no permite ser consultado desde el origen actual del frontend.

La solucion esta del lado del CMS o del servidor, no del componente React.

### Problema: el build pasa, pero no veo contenido real

`pnpm build` solo confirma compilacion.

No garantiza que:

- la API exista;
- la URL sea correcta;
- CORS este bien;
- los campos ACF vengan completos.

## Parte 11: orden recomendado si vas totalmente desde cero

Si hoy no conoces nada de WordPress, sigue este orden:

1. Entender que WordPress en este proyecto es solo CMS, no el frontend publico.
2. Levantar este repo con `VITE_CMS=mdx`.
3. Confirmar que el frontend local funciona.
4. Entrar a una instalacion WordPress y familiarizarte con `wp-admin`.
5. Instalar ACF y el mecanismo para CPTs.
6. Crear los CPTs correctos.
7. Crear los campos ACF correctos.
8. Verificar la REST API manualmente.
9. Cambiar el frontend a `VITE_CMS=wordpress`.
10. Validar contenido, slugs y detalles.
11. Correr `pnpm test` y `pnpm build`.

## Parte 12: documentos que debes tener a mano

Usa esta guia como documento principal de arranque y apóyate en estos otros archivos:

- [checklist-verificar-contenedor-y-puerto.md](./checklist-verificar-contenedor-y-puerto.md)
  Checklist corta para confirmar que Docker esta arriba y que WordPress escucha en el puerto correcto.

- [docs/wordpress/content-model.md](/D:/GitHub/Trabajo.Freelance/WebSite%20-%20t%C3%ADo%20Diego/docs/wordpress/content-model.md:1)
  Aqui estan los tipos de contenido y nombres de campos exactos.

- [docs/wordpress/editorial-guide.md](/D:/GitHub/Trabajo.Freelance/WebSite%20-%20t%C3%ADo%20Diego/docs/wordpress/editorial-guide.md:1)
  Aqui esta el flujo editorial resumido para el cliente.

- [docs/wordpress/migration-checklist.md](/D:/GitHub/Trabajo.Freelance/WebSite%20-%20t%C3%ADo%20Diego/docs/wordpress/migration-checklist.md:1)
  Aqui esta la lista de verificacion antes de considerar terminada la migracion.

## Parte 13: configuracion minima que yo usaria para empezar sin enredarnos

Si tu objetivo inmediato es avanzar sin complicarte, esta seria la ruta mas segura:

1. Dejar el frontend funcionando hoy con `mdx`.
2. Preparar WordPress en paralelo.
3. Crear primero solo el CPT `articulo` y probarlo de extremo a extremo.
4. Confirmar que `/articulos` y `/articulos/:slug` ya leen de WordPress.
5. Repetir despues con `publicacion`, `podcast`, `multimedia` y `resena`.

Eso reduce el riesgo porque no intentas migrar todo de una sola vez.

## Checklist final de arranque

Puedes considerar que ya iniciaste bien el proyecto cuando cumplas esto:

- `pnpm install` termino bien;
- `pnpm dev` levanta el frontend;
- el sitio carga con `VITE_CMS=mdx`;
- WordPress responde en `/wp-json/wp/v2`;
- existe al menos un CPT funcional;
- existe al menos un contenido publicado visible por API;
- el frontend carga ese contenido con `VITE_CMS=wordpress`;
- `pnpm test` pasa;
- `pnpm build` pasa.

## En una frase: que deberias hacer hoy primero

Si vienes completamente desde cero, empieza por esto:

1. crea `.env.local` con `VITE_CMS=mdx`;
2. corre `pnpm install`;
3. corre `pnpm dev`;
4. abre el sitio;
5. despues seguimos con la preparacion de WordPress.
