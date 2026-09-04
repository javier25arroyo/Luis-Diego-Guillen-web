# Despliegue con WordPress headless + Cloudflare Workers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Llevar el sitio a producción en `www.luisdiegoguillen.com` con Astro SSR en Cloudflare Workers y WordPress headless en `cms.luisdiegoguillen.com` (HostGator), para que el cliente administre todo el contenido desde WordPress Admin sin tocar el repositorio.

**Architecture:** La arquitectura de contenido (Astro + `ContentRepository`/`WordPressAdapter` + mu-plugin `site-content.php`) ya existe y no cambia. Este plan cubre lo que falta: (1) documentación desactualizada, (2) un job de despliegue a Cloudflare Workers en el workflow de release ya existente, (3) aprovisionar WordPress en producción, (4) cargar contenido mínimo y validar la REST API, (5) desplegar el frontend a un preview de Cloudflare sin tocar el dominio público, (6) verificar todo end-to-end, (7) el corte de DNS, y (8) el handoff editorial al cliente.

**Tech Stack:** Astro 6 SSR, `@astrojs/cloudflare`, Cloudflare Workers + Wrangler, WordPress + ACF (free) + Meta Box (free) en HostGator, GitHub Actions.

## Global Constraints

- Dominio final: `www.luisdiegoguillen.com` (apex redirige a `www`). Fuente: spec, sección "Decisión de arquitectura".
- CMS WordPress **nuevo y aislado** en `cms.luisdiegoguillen.com`, HostGator — no se reutiliza ni se toca el WordPress/Elementor que hoy corre en `www` hasta el corte (Task 7). Su contenido actual se descarta, no se migra.
- Frontend en **Cloudflare Workers**, no Vercel. `DEPLOY_VERCEL.md` y el adaptador `@astrojs/vercel` quedan intactos en el repo sin tocar; no son objetivo de este trabajo.
- Nada toca el dominio público hasta el Task 7 (corte de DNS). Los Tasks 1-6 corren en `cms.luisdiegoguillen.com` (subdominio nuevo) y en la URL `*.workers.dev` de Cloudflare.
- El despliegue del frontend se dispara por tag `vX.Y.Z` sobre `main`, extendiendo `.github/workflows/release.yml` — no se crea un pipeline paralelo.
- No se cambia el modelo de contenido (CPT/ACF en `wordpress-config/mu-plugins/site-content.php`) — ya está cerrado y probado (`wordpress.mappers.test.ts`, `wordpress.test.ts`).
- Toda acción real de push/tag/DNS/cPanel/creación de secretos se ejecuta solo con confirmación explícita del usuario antes de correrla (protocolo de acciones riesgosas de la sesión) — no es una decisión a tomar durante la ejecución, es un requisito de cada task marcado como HITL.
- Instalación reproducible siempre con `pnpm install --frozen-lockfile`; Node.js 22.x, pnpm 11.17.0 (`package.json:19-34`).

---

### Task 1: Actualizar documentación de despliegue

**Files:**
- Modify: `docs/guia-wordpress-hostgator.md`
- Create: `DEPLOY_CLOUDFLARE.md`
- Modify: `BACKLOG_DESPLIEGUE.md`

**Interfaces:**
- Consumes: ninguno.
- Produces: la documentación que los Tasks 3-8 citan por ruta (`docs/guia-wordpress-hostgator.md` §6 para aprovisionar WordPress, `DEPLOY_CLOUDFLARE.md` §5 para el corte de DNS).

- [ ] **Step 1: Corregir la referencia al proxy de desarrollo (ya no existe `vite.config.ts`)**

En `docs/guia-wordpress-hostgator.md`, reemplazar la sección 2.4 completa:

```diff
-### 2.4. Punto importante sobre puertos
-
-El frontend del repo tiene un proxy de desarrollo hacia `http://localhost:18000` en `vite.config.ts`, pero el compose local expone WordPress en `18100`.
-
-Tienes dos opciones:
-
-1. Cambiar `WORDPRESS_PROJECT_PORT=18000` en `/.env.wordpress`.
-2. Cambiar el `target` del proxy en `vite.config.ts` a `http://localhost:18100`.
-
-Si no alineas eso, el frontend parecerá "no conectado" aunque el CMS esté funcionando.
+### 2.4. Punto importante sobre puertos
+
+El compose local expone WordPress en el puerto `18100` (`WORDPRESS_PROJECT_PORT`, ver `.env.wordpress.example`). El frontend Astro no usa un proxy de desarrollo: en SSR consulta `VITE_WORDPRESS_API_URL` directamente. Para desarrollo local contra el WordPress de Docker, esa variable debe apuntar a `http://localhost:18100/wp-json/wp/v2` (ver sección 3.1).
```

- [ ] **Step 2: Reemplazar la sección 6 completa (producción) — ya no aplica subir un build de React a HostGator**

Reemplazar desde `## 6. Guía de producción en HostGator` hasta el final de la sección 6 (antes de `## 7. Referencias rápidas del repo`) por:

```md
## 6. Despliegue de WordPress en producción (HostGator)

### 6.1. Decisión de arquitectura

No uses Docker en HostGator compartido. HostGator funciona como hosting tradicional con cPanel, `public_html`, PHP y MySQL.

WordPress vive en un subdominio aislado, `cms.luisdiegoguillen.com`, con document root propio, separado de `www.luisdiegoguillen.com` (el frontend, que no vive en HostGator: ver `DEPLOY_CLOUDFLARE.md`).

### 6.2. Datos iniciales recomendados

- Título del sitio: `Luis Diego Guillén`.
- Nombre de usuario: elegir uno propio, nunca `admin`.
- Correo electrónico: el correo real de administración del sitio.
- Contraseña: generarla al momento de crear el sitio (gestor de contraseñas), no reutilizar ninguna documentada en texto plano.

### 6.3. Preparar WordPress en HostGator

Opción A (manual): descargar WordPress, subir los archivos al document root de `cms.luisdiegoguillen.com`, crear base de datos y usuario MySQL, configurar `wp-config.php`, ejecutar la instalación web.

Opción B (instalador automático): si el plan de HostGator ofrece Softaculous, úsalo para ahorrar tiempo.

### 6.4. Requisitos de PHP

HostGator exige PHP 8.1 o superior. Selecciona PHP 8.1, 8.2 o 8.3, y verifica que las extensiones necesarias para WordPress y ACF estén activas.

### 6.5. Instalar el modelo de contenido

1. Instala el plugin **Advanced Custom Fields** (versión free).
2. Instala el plugin **Meta Box** (versión free).
3. Copia `wordpress-config/mu-plugins/site-content.php` de este repositorio a `wp-content/mu-plugins/site-content.php` en el servidor (File Manager o SFTP). No requiere activación: los mu-plugins se cargan automáticamente.
4. Verifica en `wp-admin` que los 5 CPT (`articulo`, `publicacion`, `podcast`, `multimedia`, `resena`) aparecen en el menú lateral.

### 6.6. Seguridad

- HTTPS activo (certificado del hosting o Let's Encrypt vía cPanel).
- 2FA o rate limiting de login (por ejemplo Wordfence o Limit Login Attempts Reloaded).
- XML-RPC deshabilitado si no se necesita.
- Usuario `Editor` para el cliente; usuario `Administrator` separado, reservado para mantenimiento técnico.

### 6.7. Checklist de producción antes de dar acceso al cliente

- `https://cms.luisdiegoguillen.com/wp-admin` permite iniciar sesión por HTTPS.
- Los 5 CPT responden en `https://cms.luisdiegoguillen.com/wp-json/wp/v2/<cpt>`.
- La página `ajustes-del-sitio` existe y devuelve sus campos `acf.*` (comandos de la sección 5.1 de esta guía, cambiando `localhost:18100` por `cms.luisdiegoguillen.com`).
- No hay URLs de `localhost` en ninguna respuesta.
```

- [ ] **Step 3: Corregir las rutas del repo en la sección de referencias (siguen apuntando a `src/content`, la ruta real es `src/cms`)**

Reemplazar la sección `## 7. Referencias rápidas del repo` completa:

```diff
-## 7. Referencias rápidas del repo
-
-- Selector de CMS: `src/content/index.ts`
-- Adaptador WordPress: `src/content/adapters/wordpress.ts`
-- Tipos ACF: `src/content/adapters/wordpress.types.ts`
-- Mapeadores: `src/content/adapters/wordpress.mappers.ts`
-- Proxy de Vite: `vite.config.ts`
-- Stack local de WordPress: `docker-compose.wordpress.yml`
-- Variables de WordPress local: `.env.wordpress.example`
+## 7. Referencias rápidas del repo
+
+- Selector de CMS: `src/cms/index.ts`
+- Adaptador WordPress: `src/cms/adapters/wordpress.ts`
+- Tipos ACF: `src/cms/adapters/wordpress.types.ts`
+- Mapeadores: `src/cms/adapters/wordpress.mappers.ts`
+- Mu-plugin del modelo de contenido: `wordpress-config/mu-plugins/site-content.php`
+- Stack local de WordPress: `docker-compose.wordpress.yml`
+- Variables de WordPress local: `.env.wordpress.example`
+- Despliegue del frontend: `DEPLOY_CLOUDFLARE.md`
```

- [ ] **Step 4: Verificar que no quedan referencias desactualizadas**

Run: `grep -nE "vite\.config|React Router|dist/|src/content" docs/guia-wordpress-hostgator.md`
Expected: sin resultados (exit code 1 / sin líneas impresas).

- [ ] **Step 5: Crear `DEPLOY_CLOUDFLARE.md`**

Crear el archivo `DEPLOY_CLOUDFLARE.md` en la raíz del repo con este contenido exacto:

```md
# Despliegue del frontend en Cloudflare Workers

Guía de despliegue del sitio (Astro SSR) en Cloudflare Workers, con proxy de WordPress y comportamiento correcto en todas las rutas.

## 1. Proyecto en Cloudflare

El adaptador `@astrojs/cloudflare` ya está configurado en `astro.config.mjs` (activo con `DEPLOY_TARGET=cloudflare`) y `wrangler.jsonc` ya declara el nombre del Worker (`luis-diego-guillen`) y `nodejs_compat`.

| Ajuste | Valor |
| --- | --- |
| Build Command | `pnpm run build:cloudflare` |
| Despliegue | `wrangler deploy` |
| Node.js | 22.x |
| Compatibility date | la de `wrangler.jsonc` |

## 2. Variables de entorno (build)

Como `VITE_CMS` y `VITE_WORDPRESS_API_URL` empiezan con `VITE_`, Astro/Vite las incorpora en el build — deben estar presentes en el entorno donde corre `pnpm run build:cloudflare` (el job de CI, no el dashboard de Cloudflare):

```bash
VITE_CMS=wordpress
VITE_WORDPRESS_API_URL=https://cms.luisdiegoguillen.com/wp-json/wp/v2
```

`WORDPRESS_CMS_ORIGIN` no necesita configurarse: su valor por defecto en `src/pages/wp-json/[...path].ts` ya es `https://cms.luisdiegoguillen.com`, el dominio real de este proyecto.

## 3. Proxy `/wp-json/*` sin CORS

Igual que en Vercel (ver `DEPLOY_VERCEL.md` §3): `src/pages/wp-json/[...path].ts` reenvía `/wp-json/*` al CMS en el servidor. El runtime de Workers necesita `nodejs_compat` (ya activo en `wrangler.jsonc`) para que `fetch` y las APIs de Astro SSR funcionen igual que en Vercel.

## 4. Despliegue

### 4.1. Manual (primera vez / diagnóstico)

```bash
pnpm install
pnpm run build:cloudflare
npx wrangler deploy
```

Requiere `wrangler login` o la variable `CLOUDFLARE_API_TOKEN` en el entorno.

### 4.2. Automático (CI, por tag de release)

`.github/workflows/release.yml` despliega automáticamente al publicar un tag `vX.Y.Z` (job `deploy-cloudflare`). Requiere el secret `CLOUDFLARE_API_TOKEN` configurado en GitHub (`Settings → Secrets and variables → Actions`).

## 5. Dominio personalizado

Cloudflare Workers Custom Domains exige que la zona DNS de `luisdiegoguillen.com` esté en Cloudflare (nameservers apuntando a Cloudflare, no a HostGator). Pasos:

1. Añadir `luisdiegoguillen.com` como zona en Cloudflare.
2. Cambiar los nameservers en el registrador del dominio a los que indique Cloudflare.
3. Dentro de esa zona: `www` como Custom Domain del Worker `luis-diego-guillen`; `cms` como registro A/CNAME apuntando al hosting de HostGator; apex (`luisdiegoguillen.com`) con una regla de redirección permanente a `www`.

> El cambio de nameservers afecta el dominio público en producción: no se ejecuta hasta completar el corte (ver el plan de despliegue, Task 7).

## 6. Caché y publicaciones nuevas

`src/middleware.ts` ya añade a las páginas HTML `Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=600`. Verificar una vez desplegado que Workers no la sobrescribe (ver checklist §7).

## 7. Checklist de verificación (preview `*.workers.dev`)

- [ ] `pnpm run build:cloudflare` compila sin errores.
- [ ] `wrangler deploy` publica y devuelve una URL `*.workers.dev`.
- [ ] Esa URL carga la portada con contenido real de WordPress (`VITE_CMS=wordpress`).
- [ ] `<preview>/wp-json/wp/v2/articulo` responde JSON del CMS (proxy).
- [ ] Recarga directa de `/autor` y de un detalle por slug responde 200 (sin 404).
- [ ] Una publicación nueva en WordPress aparece en el frontend en ~1 minuto.
- [ ] La cabecera `Cache-Control` de una página HTML coincide con la de `src/middleware.ts`.
```

- [ ] **Step 6: Añadir la nota de "superado" a `BACKLOG_DESPLIEGUE.md`**

Insertar, inmediatamente después del título `# Backlog de despliegue` (línea 1) y antes de `## Objetivo`:

```diff
 # Backlog de despliegue
 
+> **Superado.** Este backlog asumía frontend en Vercel/GitHub Pages y no se
+> ejecutó más allá de `BKL-06`. La decisión vigente (frontend en Cloudflare
+> Workers, CMS en HostGator) y el plan activo están en
+> [`docs/superpowers/specs/2026-08-04-despliegue-wordpress-cloudflare-design.md`](docs/superpowers/specs/2026-08-04-despliegue-wordpress-cloudflare-design.md)
+> y [`docs/superpowers/plans/2026-08-04-despliegue-wordpress-cloudflare.md`](docs/superpowers/plans/2026-08-04-despliegue-wordpress-cloudflare.md).
+> Se conserva como registro histórico; sus checklists (`BKL-04`, `BKL-08`,
+> `BKL-09`, `BKL-10`) siguen siendo material de referencia reutilizado en el
+> plan vigente.
+
 ## Objetivo
```

- [ ] **Step 7: Verificar que `DEPLOY_CLOUDFLARE.md` existe y tiene las secciones esperadas**

Run: `grep -c "^## " DEPLOY_CLOUDFLARE.md`
Expected: `7`

- [ ] **Step 8: Commit**

```bash
git add docs/guia-wordpress-hostgator.md DEPLOY_CLOUDFLARE.md BACKLOG_DESPLIEGUE.md
git commit -m "docs: actualizar guia de WordPress y agregar guia de despliegue en Cloudflare Workers"
```

---

### Task 2: Añadir el job de despliegue a Cloudflare Workers en `release.yml`

**Files:**
- Modify: `.github/workflows/release.yml`

**Interfaces:**
- Consumes: el secret `CLOUDFLARE_API_TOKEN` (se crea en Task 5) y el script `build:cloudflare` ya existente en `package.json`.
- Produces: un segundo job `deploy-cloudflare` visible en `gh run view` de cada tag `vX.Y.Z`, que Task 5 usa para confirmar el primer despliegue real.

- [ ] **Step 1: Añadir el job al final del archivo**

En `.github/workflows/release.yml`, después del último step del job `release` (`Registrar el release en el resumen`, termina en la línea 71 con `}}`), añadir un job nuevo al mismo nivel que `release:`:

```diff
       - name: Registrar el release en el resumen
         run: |
           {
             echo "### Release $TAG"
             echo "- Commit: $GITHUB_SHA"
             echo "- Fecha: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
           } >> "$GITHUB_STEP_SUMMARY"
+
+  deploy-cloudflare:
+    name: deploy-cloudflare
+    needs: release
+    runs-on: ubuntu-latest
+    environment:
+      name: production
+      url: https://www.luisdiegoguillen.com
+    steps:
+      - name: Checkout
+        uses: actions/checkout@v4
+
+      - name: Configurar pnpm
+        uses: pnpm/action-setup@v4
+
+      - name: Configurar Node.js
+        uses: actions/setup-node@v4
+        with:
+          node-version: '22'
+          cache: 'pnpm'
+
+      - name: Instalar dependencias
+        run: pnpm install --frozen-lockfile
+
+      - name: Compilar para Cloudflare Workers
+        run: pnpm run build:cloudflare
+        env:
+          VITE_CMS: wordpress
+          VITE_WORDPRESS_API_URL: https://cms.luisdiegoguillen.com/wp-json/wp/v2
+
+      - name: Desplegar a Cloudflare Workers
+        uses: cloudflare/wrangler-action@v3
+        with:
+          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
+          command: deploy
```

`needs: release` asegura que si la validación del tag o las pruebas fallan, nunca se intenta desplegar.

- [ ] **Step 2: Validar sintaxis YAML localmente**

Run: `python -c "import yaml,sys; yaml.safe_load(open('.github/workflows/release.yml'))"`
Expected: sin error de parseo (sin salida).

Si Python no está disponible: `node -e "require('yaml').parse(require('fs').readFileSync('.github/workflows/release.yml','utf8'))"` como alternativa, o al menos una revisión visual de indentación.

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/release.yml
git commit -m "ci: agregar despliegue a Cloudflare Workers al publicar un tag de release"
```

---

### Task 3: Aprovisionar WordPress headless en producción (HostGator)

**Files:** Ninguno — tarea operativa (cPanel, wp-admin), sin cambios de código en este repositorio salvo copiar un archivo ya existente al servidor.

**Interfaces:**
- Consumes: `wordpress-config/mu-plugins/site-content.php` (ya existe en el repo, sin cambios).
- Produces: `https://cms.luisdiegoguillen.com` respondiendo con WordPress + ACF + Meta Box + el mu-plugin activo — Task 4 depende de esto para cargar contenido, Task 6 depende de esto para las pruebas end-to-end.

**HITL — bloqueado por:** acceso a cPanel de HostGator y confirmación de que HostGator sigue siendo el hosting real (ya confirmado por el usuario en esta conversación).

- [ ] **Step 1: Crear el subdominio `cms.luisdiegoguillen.com` en cPanel**

Pedir confirmación al usuario antes de tocar cPanel. Luego, en cPanel → Subdominios: crear `cms` con document root propio (no compartido con `public_html` del dominio principal).

- [ ] **Step 2: Instalar WordPress en ese subdominio**

Seguir `docs/guia-wordpress-hostgator.md` §6.2-6.4 (datos iniciales, instalación manual o Softaculous, PHP 8.1+).

Run (verificación): `Invoke-RestMethod "https://cms.luisdiegoguillen.com/wp-json/"`
Expected: JSON con la clave `"name"` (nombre del sitio) — confirma que WordPress y su REST API están activos.

- [ ] **Step 3: Instalar ACF (free) y Meta Box (free)**

Desde `wp-admin → Plugins → Añadir nuevo`, buscar e instalar/activar "Advanced Custom Fields" y "Meta Box".

- [ ] **Step 4: Copiar el mu-plugin del modelo de contenido**

Subir `wordpress-config/mu-plugins/site-content.php` (de este repositorio, sin modificar) a `wp-content/mu-plugins/site-content.php` en el servidor, vía File Manager de cPanel o SFTP.

Run (verificación): `Invoke-RestMethod "https://cms.luisdiegoguillen.com/wp-json/wp/v2/types" | Select-Object -ExpandProperty articulo`
Expected: un objeto con `rest_base: "articulo"` — confirma que el CPT quedó registrado.

- [ ] **Step 5: Configurar seguridad**

HTTPS activo, 2FA o rate limiting de login, XML-RPC deshabilitado (`docs/guia-wordpress-hostgator.md` §6.6).

- [ ] **Step 6: Crear los usuarios**

Un usuario `Editor` para el cliente, un usuario `Administrator` separado para mantenimiento técnico. No usar `admin` como nombre de usuario en ninguno de los dos.

---

### Task 4: Cargar contenido mínimo y verificar la REST API

**Files:** Ninguno — contenido en WordPress Admin, sin cambios de código.

**Interfaces:**
- Consumes: `https://cms.luisdiegoguillen.com` (Task 3).
- Produces: al menos una pieza publicada por CPT y la página `ajustes-del-sitio` — Task 6 depende de este contenido para la verificación end-to-end.

- [ ] **Step 1: Crear la página de ajustes del sitio**

En `wp-admin → Páginas`, crear una página con slug `ajustes-del-sitio` y completar al menos los campos del checklist mínimo recomendado (`docs/guia-wordpress-hostgator.md` §4.8.1): `site_name`, `roles`, `tagline`, `email`, `license`, `nav_items`, `home_hero_title`, `home_featured_slug`, `home_news`, `author_name`, `footer_summary`, `contact_title`.

- [ ] **Step 2: Crear una pieza publicada por cada CPT**

Un `articulo`, una `publicacion`, un `podcast`, un `multimedia`, una `resena`, siguiendo los ejemplos mínimos de `docs/guia-wordpress-hostgator.md` §4.3-4.7.

- [ ] **Step 3: Verificar cada endpoint REST**

Run:

```powershell
Invoke-RestMethod "https://cms.luisdiegoguillen.com/wp-json/wp/v2/pages?slug=ajustes-del-sitio"
Invoke-RestMethod "https://cms.luisdiegoguillen.com/wp-json/wp/v2/articulo?per_page=1"
Invoke-RestMethod "https://cms.luisdiegoguillen.com/wp-json/wp/v2/publicacion?per_page=1"
Invoke-RestMethod "https://cms.luisdiegoguillen.com/wp-json/wp/v2/podcast?per_page=1"
Invoke-RestMethod "https://cms.luisdiegoguillen.com/wp-json/wp/v2/multimedia?per_page=1"
Invoke-RestMethod "https://cms.luisdiegoguillen.com/wp-json/wp/v2/resena?per_page=1"
```

Expected: cada comando devuelve un array con al menos un elemento (dos para `pages`, que ya no está vacío), y el de `pages` incluye un objeto `acf` con los campos completados en el Step 1.

---

### Task 5: Configurar el secreto de Cloudflare y desplegar al preview

**Files:** Ninguno — configuración de GitHub y primer despliegue real; el código ya quedó listo en el Task 2.

**Interfaces:**
- Consumes: el job `deploy-cloudflare` de `release.yml` (Task 2).
- Produces: una URL `*.workers.dev` sirviendo el sitio — Task 6 la usa para la verificación end-to-end.

**HITL — bloqueado por:** cuenta de Cloudflare.

- [ ] **Step 1: Crear el API Token de Cloudflare**

En el dashboard de Cloudflare: `My Profile → API Tokens → Create Token`, con permiso de edición de Workers Scripts. Pedir confirmación antes de continuar si esto implica compartir el token con alguien fuera de esta sesión.

- [ ] **Step 2: Guardar el token como secret de GitHub**

Pedir confirmación al usuario, luego:

```bash
gh secret set CLOUDFLARE_API_TOKEN
```

(pega el valor cuando lo pida; no lo pases como argumento en texto plano en la terminal).

- [ ] **Step 3: Publicar un tag de release para disparar el primer despliegue**

`package.json` está en `1.0.0` y el tag `v1.0.0` ya existe (usado como prueba del pipeline de CI). Pedir confirmación al usuario, luego, desde `main` actualizado:

```bash
git switch main
git pull --ff-only origin main
pnpm version minor --no-git-tag-version
git add package.json pnpm-lock.yaml
git commit -m "chore(release): v1.1.0"
git push origin main
git tag -a v1.1.0 -m "Release v1.1.0: primer despliegue a Cloudflare Workers"
git push origin v1.1.0
```

- [ ] **Step 4: Confirmar que el despliegue corrió y publicó**

Run: `gh run list --workflow=release.yml --limit 1` y luego `gh run view <run-id> --log`
Expected: los dos jobs (`release` y `deploy-cloudflare`) en `success`; el log del segundo muestra la URL `*.workers.dev` publicada por `wrangler deploy`.

---

### Task 6: Verificación end-to-end en el preview de Cloudflare

**Files:** Ninguno — task de verificación pura.

**Interfaces:**
- Consumes: la URL `*.workers.dev` del Task 5 y el contenido del Task 4.

- [ ] **Step 1: Checklist de `DEPLOY_CLOUDFLARE.md` §7**

Recorrer los 7 puntos de esa checklist (creada en el Task 1) contra la URL `*.workers.dev` real.

- [ ] **Step 2: Publicar una pieza nueva desde WordPress Admin sin tocar el repositorio**

Crear y publicar un segundo `articulo` de prueba directamente en `wp-admin`. Esperar hasta 60 segundos (`s-maxage=60` de `src/middleware.ts`) y recargar `/articulos` en el preview.

Expected: el nuevo artículo aparece en el listado y en su detalle por slug, sin ningún commit ni redeploy.

- [ ] **Step 3: Confirmar que un borrador no es visible**

Crear un tercer `articulo` como borrador (sin publicar). Recargar `/articulos` en el preview.

Expected: el borrador no aparece en el listado público ni en su URL de detalle (404).

---

### Task 7: Corte de DNS a producción

**Files:** Ninguno — cambios de DNS y hosting.

**Interfaces:**
- Consumes: el preview verificado del Task 6.

**HITL — bloqueado por:** control del registrador del dominio para cambiar nameservers; acceso a cPanel del sitio actual.

- [ ] **Step 1: Backup del sitio Elementor actual**

Pedir confirmación explícita al usuario (acción irreversible sobre un sistema en producción). Luego, en cPanel del hosting actual de `www.luisdiegoguillen.com`: generar y descargar un backup completo (archivos + base de datos), aunque su contenido se vaya a descartar.

- [ ] **Step 2: Añadir el dominio como zona en Cloudflare**

En el dashboard de Cloudflare: `Add a Site`, ingresar `luisdiegoguillen.com`. Cloudflare escanea los registros DNS existentes (incluido el WordPress actual) y muestra los nameservers a configurar.

- [ ] **Step 3: Cambiar los nameservers en el registrador**

Pedir confirmación explícita al usuario (afecta el dominio público en producción). Luego, en el panel del registrador del dominio, reemplazar los nameservers actuales por los de Cloudflare.

Run (verificación, puede tardar horas en propagar): `Resolve-DnsName luisdiegoguillen.com -Type NS`
Expected: los nameservers listados son los de Cloudflare.

- [ ] **Step 4: Configurar los registros dentro de la zona de Cloudflare**

- `cms` → registro A o CNAME apuntando al hosting de HostGator (mismo destino que usaba antes del cambio de nameservers).
- `www` → Custom Domain del Worker `luis-diego-guillen` (`Workers & Pages → luis-diego-guillen → Settings → Domains & Routes → Add Custom Domain`).
- Apex `luisdiegoguillen.com` → regla de redirección permanente (301) a `https://www.luisdiegoguillen.com`.

- [ ] **Step 5: Smoke test de producción**

Run:

```powershell
Invoke-WebRequest "https://www.luisdiegoguillen.com" -MaximumRedirection 0
Invoke-WebRequest "https://luisdiegoguillen.com" -MaximumRedirection 0
Invoke-RestMethod "https://cms.luisdiegoguillen.com/wp-json/wp/v2/articulo?per_page=1"
```

Y manualmente: home, listados, detalle por slug de cada tipo de contenido, formulario de contacto, vista móvil, HTTPS sin contenido mixto (checklist `BKL-09` de `BACKLOG_DESPLIEGUE.md`).

---

### Task 8: Handoff editorial al cliente

**Files:** Ninguno.

**Interfaces:**
- Consumes: producción verificada (Task 7).

- [ ] **Step 1: Publicación supervisada**

El cliente, usando su usuario `Editor`, publica una pieza real desde `wp-admin` siguiendo `docs/wordpress/editorial-guide.md`, con el desarrollador presente para resolver dudas.

- [ ] **Step 2: Confirmar visibilidad sin intervención del repositorio**

La pieza publicada por el cliente aparece en `https://www.luisdiegoguillen.com` dentro de ~1 minuto, sin ningún commit, build manual ni despliegue adicional.

---

## Self-Review (cobertura del plan)

- Las 8 fases del spec (`docs/superpowers/specs/2026-08-04-despliegue-wordpress-cloudflare-design.md`) tienen cada una su task: Fase 0 (confirmaciones) está repartida como bloqueo HITL explícito en los Tasks 3, 5 y 7; Fase 1→Task 3; Fase 2→Task 4; Fase 3→Task 2 y 5; Fase 4→Task 6; Fase 5→Task 7; Fase 6→Task 7 Step 5; Fase 7→Task 1 y 8.
- Ningún task depende de un archivo o comando no definido en un task anterior: `build:cloudflare` ya existe en `package.json`, `wrangler.jsonc` ya existe, `site-content.php` ya existe.
- Los riesgos del spec (aislamiento hasta el corte, backup antes de sobrescribir, rollback de contenido y de DNS) están cubiertos: aislamiento por diseño de los Tasks 1-6, backup en Task 7 Step 1, rollback de contenido ya documentado en `docs/wordpress/migration-checklist.md` (sin cambios), rollback de DNS es revertir nameservers (Task 7 Step 3, implícito si algo falla).
