# Diseño: consolidación de documentación de despliegue y WordPress

## Objetivo

Reducir 10 documentos dispersos sobre despliegue y WordPress —varios
desactualizados desde la migración de React/Vite a Astro SSR— a 4 documentos
únicos por aspecto, reflejando la arquitectura de producción ya decidida:
WordPress administrado en HostGator (subdominio `cms.*`) y frontend Astro SSR
en Vercel. GitHub Pages queda descartado como plataforma de frontend.

## Contexto

El repositorio acumuló documentación en dos oleadas: una anterior a la
migración a Astro (`docs/guia-wordpress-hostgator.md`,
`docs/wordpress/checklist-verificar-contenedor-y-puerto.md`,
`docs/wordpress/guia-docker-wordpress.md`) y otra posterior
(`BACKLOG_DESPLIEGUE.md`, `DEPLOY_VERCEL.md`, `HOSTING.md`,
`MIGRATION_ASTRO.md`, `SPIKE_GITHUB_PAGES.md`). Ambas coexisten hoy, algunas
contradiciéndose:

- `docs/guia-wordpress-hostgator.md` describe subir un build de React a
  `public_html` de HostGator vía `.htaccess` para React Router. Esto ya no
  aplica: el frontend es Astro SSR y vive en Vercel, no en HostGator.
- `docs/wordpress/checklist-verificar-contenedor-y-puerto.md` apunta a un
  repositorio distinto (`D:\GitHub\wordpress-docker-local-dev`, puerto
  `18000`), que contradice el `docker-compose.wordpress.yml` real de este
  proyecto (puerto `18100`, ver `.env.wordpress.example`).
- `docs/wordpress/content-model.md` y `docs/wordpress/migration-checklist.md`
  se solapan en gran parte (mismos CPT, mismos campos ACF, mismos criterios de
  validación).
- `docs/wordpress/guia-docker-wordpress.md` repite, casi línea por línea, la
  Parte 1.1 de `docs/wordpress/iniciar-proyecto-wordpress.md`.
- `SPIKE_GITHUB_PAGES.md` y `HOSTING.md` documentan una alternativa de
  hosting (GitHub Pages) que ya no se va a usar: el cliente pidió HostGator
  para WordPress y el frontend se queda en Vercel (decisión tomada en esta
  conversación, cierra `BKL-01`).

## Decisión de arquitectura (cierra BKL-01)

- **Frontend**: Astro SSR en Vercel (`DEPLOY_VERCEL.md`), sin cambios de
  código. GitHub Pages no se adopta.
- **CMS**: WordPress en HostGator, en subdominio `cms.<dominio>`, aislado del
  dominio principal.
- El `DEPLOY_TARGET=pages` de `astro.config.mjs` y el workflow
  `.github/workflows/deploy-pages.yml` se dejan intactos en el código (no es
  parte de este trabajo tocar código), pero dejan de documentarse como ruta
  vigente.

## Documentos resultado

### 1. Backlog maestro — `BACKLOG_DESPLIEGUE.md` (raíz, se actualiza in-place)

- `BKL-01` pasa de "decisión pendiente" a "cerrado: Vercel + HostGator".
- `BKL-05` (spike GitHub Pages) pasa a "completado, no adoptado", con una nota
  de 5 líneas resumiendo el resultado del spike (rutas limpias sí, pero
  contenido no en vivo y sin funciones de servidor) en vez del documento
  completo.
- `BKL-02` a `BKL-10` se mantienen con su numeración; se revisan sus
  criterios de aceptación para que ya no dependan de una decisión pendiente
  ni referencien archivos que este trabajo elimina.
- La sección "Decisión pendiente" al final del archivo se reemplaza por
  "Decisión tomada", con el resumen de GitHub Pages incluido ahí.

### 2. Config. Hosting/HostGator — `docs/despliegue/hosting-hostgator.md` (nuevo)

Contenido, tomado de la sección 6 de `docs/guia-wordpress-hostgator.md`:

- Decisión de arquitectura (subdominio vs subdirectorio para WordPress).
- Datos iniciales recomendados para la instalación (usuario, correo; la
  contraseña de ejemplo se sustituye por una instrucción de generarla al
  momento, no se documenta un valor fijo en texto plano).
- Instalación manual vs Softaculous.
- Requisitos de PHP (8.1+) y extensiones.
- SSL, backups, checklist de producción antes de abrir el sitio.

Se excluye explícitamente todo lo referente a subir el build del frontend a
`public_html` y el `.htaccess` de rutas SPA: esa parte ya no aplica porque el
frontend no vive en HostGator.

### 3. Config. WordPress/CMS — `docs/despliegue/wordpress-cms.md` (nuevo)

Fusiona:

- La tabla completa de CPTs y campos ACF de `docs/wordpress/content-model.md`.
- El checklist de `docs/wordpress/migration-checklist.md` (antes de cargar
  contenido, carga, validación técnica/editorial, corte, rollback).
- Los puntos de seguridad dispersos en ambos archivos y en
  `docs/wordpress/iniciar-proyecto-wordpress.md`: 2FA/rate limiting de login,
  XML-RPC deshabilitado, CORS restringido al dominio del frontend.

Este documento queda como referencia técnica única del contrato de contenido
entre WordPress y el frontend.

### 4. Config. Frontend/Vercel — `DEPLOY_VERCEL.md` (raíz, in-place)

Ya está vigente y correcto tras la migración a Astro. Se revisa que no falte
nada ahora que `BKL-01` está cerrado (por ejemplo, quitar cualquier condicional
"se coordina con BKL-01" y dejarlo en indicativo).

## Documentos que se mantienen sin fusionar

- `docs/wordpress/editorial-guide.md`: audiencia distinta (el cliente que
  publica, no quien despliega). No se toca.
- `MIGRATION_ASTRO.md`: registro histórico de la migración SPA→Astro. No se
  toca.
- `docs/wordpress/iniciar-proyecto-wordpress.md`: guía de onboarding paso a
  paso para alguien sin experiencia previa con WordPress headless. Se
  actualiza únicamente la referencia rota `src/content/index.ts` →
  `src/cms/index.ts`, y absorbe el contenido que no está ya cubierto en
  `docs/wordpress/guia-docker-wordpress.md` (credenciales por defecto de
  phpMyAdmin, nota sobre Mailpit) antes de que ese archivo se elimine.

## Documentos que se eliminan

| Archivo | Motivo |
| --- | --- |
| `docs/guia-wordpress-hostgator.md` | Fusionado en los documentos 2 y 3; el resto (conexión frontend↔WordPress) ya duplicaba `iniciar-proyecto-wordpress.md`. |
| `docs/wordpress/content-model.md` | Fusionado en el documento 3. |
| `docs/wordpress/migration-checklist.md` | Fusionado en el documento 3. |
| `docs/wordpress/guia-docker-wordpress.md` | Duplicaba la Parte 1.1 de `iniciar-proyecto-wordpress.md`; contenido único absorbido ahí. |
| `docs/wordpress/checklist-verificar-contenedor-y-puerto.md` | Apunta a otro repositorio y otro puerto; contradice el stack Docker real de este proyecto. Se elimina sin fusionar. |
| `SPIKE_GITHUB_PAGES.md` | Ruta descartada; resumen de 5 líneas queda en el backlog maestro. |
| `HOSTING.md` | Documentaba la convivencia Vercel/GitHub Pages, ya sin objeto tras cerrar `BKL-01`. |

## Referencias cruzadas a actualizar

Tras eliminar `content-model.md` y `migration-checklist.md`, se debe corregir
cualquier enlace relativo que apunte a ellos, al menos en:

- `docs/wordpress/editorial-guide.md`
- `docs/wordpress/iniciar-proyecto-wordpress.md`
- `BACKLOG_DESPLIEGUE.md`

## Fuera de alcance

- Cambios de código (`astro.config.mjs`, workflows de GitHub Actions,
  `src/cms/`).
- Ejecutar cualquier tarea del backlog (aprovisionar HostGator, migrar
  contenido, cambiar DNS). Este trabajo es solo de documentación.
- Configurar secretos o pipelines de CI/CD reales.

## Criterios de aceptación

- Existen exactamente los 4 documentos descritos, con el contenido fusionado
  correspondiente y sin contradicciones entre ellos.
- Los 7 archivos listados para eliminar ya no existen en el repositorio.
- Ningún documento restante enlaza a una ruta eliminada.
- `BACKLOG_DESPLIEGUE.md` no contiene ninguna decisión marcada como
  "pendiente" relativa a la plataforma de frontend.
- `docs/despliegue/hosting-hostgator.md` no menciona subir el frontend a
  HostGator.
