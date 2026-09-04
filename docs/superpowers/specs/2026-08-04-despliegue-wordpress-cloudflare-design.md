# Diseño: despliegue a producción con WordPress headless + Cloudflare Workers

## Objetivo

Llevar el sitio a producción con la arquitectura que el repo ya construyó
(Astro SSR + WordPress headless) para que el cliente administre todo el
contenido desde WordPress Admin, sin tocar el repositorio. Dominio final:
`www.luisdiegoguillen.com`.

## Contexto

- El repo ya tiene la arquitectura decidida y en gran parte construida:
  `ContentRepository` con `MdxAdapter`/`WordPressAdapter`
  ([src/cms/adapters](../../../src/cms/adapters)), mu-plugin
  [wordpress-config/mu-plugins/site-content.php](../../../wordpress-config/mu-plugins/site-content.php)
  que registra los 5 CPT (`articulo`, `publicacion`, `podcast`, `multimedia`,
  `resena`) más ACF (free) y Meta Box (free) por código — no hay que crear
  campos a mano en el admin — y un puente REST que expone los valores de Meta
  Box bajo la clave `acf` que el adaptador espera. Stack Docker local ya
  funcional (`docker-compose.wordpress.yml`).
- `www.luisdiegoguillen.com` está **hoy en vivo**: WordPress clásico con tema
  Elementor, título "INICIO -". El cliente confirmó que ese es el dominio
  final a usar; su contenido actual se descarta sin migrar (no es contenido
  real del cliente).
- Hosting confirmado por el usuario: HostGator sigue siendo el hosting real
  del dominio.
- Decisión nueva de esta conversación: el frontend Astro se despliega en
  **Cloudflare Workers** (adaptador `@astrojs/cloudflare`, ya en
  `package.json` y `wrangler.jsonc`), no en Vercel. Esto reemplaza la
  decisión de un spec anterior
  ([2026-07-23-consolidacion-docs-despliegue-design.md](2026-07-23-consolidacion-docs-despliegue-design.md))
  que había cerrado `BKL-01` a favor de Vercel — ese spec además nunca se
  ejecutó (los documentos que debía fusionar/eliminar siguen todos presentes
  sin cambios), así que no hay trabajo previo que revertir, solo una decisión
  desactualizada que reemplazar.
- Dominios personalizados de Cloudflare Workers requieren que la zona DNS del
  dominio esté en Cloudflare. Hoy el dominio resuelve por Apache/HostGator, lo
  que indica que su DNS probablemente vive ahí también. Mover la zona a
  Cloudflare es un paso nuevo, no documentado en ningún spec previo.
- `BACKLOG_DESPLIEGUE.md` (backlog con convención HITL/AFK ya establecida) y
  `docs/guia-wordpress-hostgator.md` siguen describiendo la app pre-Astro
  (React/Vite, `dist/`, `.htaccess` de React Router, solo Vercel) y quedan
  desactualizados con esta decisión.
- No hay workflow de despliegue a ningún hosting todavía.
  `.github/workflows/deploy-pages.yml` es solo el spike descartado de GitHub
  Pages (`BKL-05`). El flujo de release ya decidido en
  [2026-07-19-production-release-workflow-design.md](2026-07-19-production-release-workflow-design.md)
  despliega a producción disparado por tags `vX.Y.Z` sobre `main`
  (`.github/workflows/release.yml` ya valida y compila en ese punto, pero
  todavía no despliega a ningún proveedor — ver su "Plan de implementación
  posterior", paso 4). Este trabajo completa ese paso pendiente con Cloudflare
  como proveedor, en vez de crear un pipeline de despliegue paralelo.

## Decisión de arquitectura

- **Frontend**: Astro SSR en Cloudflare Workers, dominio `www.luisdiegoguillen.com`
  (apex redirige a `www`). Despliegue disparado por tag `vX.Y.Z` sobre `main`,
  añadiendo un paso `wrangler deploy` a `release.yml` existente.
- **CMS**: WordPress nuevo y aislado en `cms.luisdiegoguillen.com`, HostGator.
  No se reutiliza el WordPress/Elementor que hoy corre en `www` — se
  reemplaza sin migrar su contenido.
- **DNS**: la zona de `luisdiegoguillen.com` se mueve a Cloudflare
  (nameservers). Dentro de esa zona: `www` como Cloudflare Workers Custom
  Domain, `cms` como registro apuntando a HostGator.
- Nada de esto toca el dominio público hasta la fase de corte: Fases 1-4
  corren enteramente en `cms.luisdiegoguillen.com` (subdominio nuevo) y en la
  URL de preview `*.workers.dev` de Cloudflare.

## Fases

1. **Fase 0 — Confirmaciones bloqueantes (HITL)**: acceso cPanel HostGator,
   cuenta Cloudflare, control del registrador del dominio para cambiar
   nameservers. Nada de infraestructura arranca sin esto.
2. **Fase 1 — CMS WordPress en producción**: instalar WordPress en
   `cms.luisdiegoguillen.com`; instalar ACF (free) y Meta Box (free); copiar
   `wordpress-config/mu-plugins/site-content.php` a `wp-content/mu-plugins/`;
   usuario `Editor` para el cliente, `Administrator` separado para
   mantenimiento; HTTPS; 2FA o rate limiting en login; XML-RPC deshabilitado.
3. **Fase 2 — Contenido mínimo de prueba**: una pieza por CPT más la página
   `ajustes-del-sitio`, y verificar cada endpoint REST responde con los
   campos esperados (comandos ya existen en
   `docs/guia-wordpress-hostgator.md` §5.1, solo cambia el dominio de
   `localhost:18100` al de producción).
4. **Fase 3 — Despliegue del frontend en Cloudflare Workers**: extender
   `release.yml` con un job de `wrangler deploy` gated por tag `vX.Y.Z`,
   usando el secreto `CLOUDFLARE_API_TOKEN`; variables de build
   `VITE_CMS=wordpress` y
   `VITE_WORDPRESS_API_URL=https://cms.luisdiegoguillen.com/wp-json/wp/v2`.
   Primer despliegue solo a la URL `*.workers.dev`, sin dominio público
   todavía.
5. **Fase 4 — Verificación end-to-end en preview**: confirmar que el proxy
   `/wp-json/*` y el middleware de caché funcionan bajo el runtime de
   Workers, y que una publicación real hecha desde WordPress Admin aparece en
   el preview sin tocar el repositorio (equivalente a `BKL-07`).
6. **Fase 5 — Corte de DNS**: backup completo por cPanel del sitio Elementor
   actual antes de sobrescribirlo (aunque su contenido se descarte, es una
   acción irreversible sobre un sistema en producción); mover nameservers del
   dominio a Cloudflare; `cms` apunta a HostGator; `www` como Custom Domain
   de Workers; apex redirige a `www`.
7. **Fase 6 — Smoke test post-corte**: reutilizar el checklist ya escrito en
   `BACKLOG_DESPLIEGUE.md` (`BKL-09`): home, listados, detalle por slug, REST
   directo, formulario de contacto, vista móvil, HTTPS sin contenido mixto.
8. **Fase 7 — Documentación y handoff**: reescribir
   `docs/guia-wordpress-hostgator.md` (hoy describe subir `dist/` de
   React/Vite a HostGator, ya no aplica); marcar `BACKLOG_DESPLIEGUE.md` como
   superado por este plan; publicación supervisada del cliente usando
   `docs/wordpress/editorial-guide.md`.

## Riesgos y rollback

- **Aislamiento por defecto**: Fases 1-4 no exponen nada en el dominio
  público; el único punto de no-retorno es la Fase 5.
- **Backup antes de sobrescribir**: cPanel completo (archivos + base de
  datos) del WordPress/Elementor actual antes del corte, aunque su contenido
  quede descartado.
- **Rollback de contenido**: ya documentado en
  `docs/wordpress/migration-checklist.md` — cambiar `VITE_CMS` a `mdx` y
  redesplegar.
- **Rollback de DNS**: revertir nameservers al registrador/proveedor
  anterior; no se borra el WordPress anterior hasta confirmar que el corte
  fue exitoso.
- **Rollback de release**: ya cubierto por el flujo de tags — redesplegar el
  último tag estable, nunca reescribir un tag publicado.

## Validación

- `pnpm check`, `pnpm test` y `pnpm build` (o `pnpm build:cloudflare`) en
  verde antes de cada despliegue.
- REST de WordPress responde con los campos esperados por cada CPT y por la
  página de ajustes (criterios ya listados en
  `docs/wordpress/content-model.md` y `docs/guia-wordpress-hostgator.md`).
- Checklist de `BKL-09` en `BACKLOG_DESPLIEGUE.md` como smoke test post-corte.
- Verificación explícita de que las variables sin prefijo `VITE_`
  (`WORDPRESS_CMS_ORIGIN`, `WORDPRESS_SITE_ORIGIN`) siguen resolviendo en
  tiempo de ejecución bajo el adaptador de Cloudflare igual que bajo Vercel —
  es el único punto donde el cambio de adaptador podría comportarse distinto
  y no está probado hoy.

## Documentos a actualizar o crear

| Documento | Acción |
| --- | --- |
| `docs/guia-wordpress-hostgator.md` | Reescribir: quitar todo lo de React/Vite/`dist/`/`.htaccess` de rutas SPA (el frontend ya no vive en HostGator); dejar solo la parte de WordPress en HostGator con el dominio real. |
| `DEPLOY_CLOUDFLARE.md` (nuevo, raíz) | Análogo a `DEPLOY_VERCEL.md` pero para Cloudflare Workers: proyecto, variables de entorno, Custom Domain, checklist de verificación en preview. |
| `BACKLOG_DESPLIEGUE.md` | Añadir nota al inicio: superado por este plan (referencia a este spec y al plan derivado); no se reescribe línea por línea. |
| `docs/superpowers/specs/2026-07-23-consolidacion-docs-despliegue-design.md` | Sin cambios de contenido; este nuevo spec lo reemplaza en la práctica (Cloudflare en vez de Vercel) — no se edita un spec ya cerrado, queda como registro histórico. |

## Fuera de alcance

- Migrar contenido real del sitio Elementor actual (confirmado descartable).
- Elegir un plugin de seguridad específico para WordPress (se define en la
  Fase 1 al ejecutar, no es una decisión de diseño).
- Cambiar el modelo de contenido (CPTs/campos ACF) — ya está cerrado y
  probado con tests (`wordpress.mappers.test.ts`, `wordpress.test.ts`).
- Dejar Vercel como alternativa mantenida: el adaptador y `DEPLOY_VERCEL.md`
  quedan en el repo sin tocar, pero no son el objetivo de este trabajo.

## Criterios de aceptación

- WordPress responde en `https://cms.luisdiegoguillen.com` con los 5 CPT y la
  página de ajustes, todos con `show_in_rest=true` y los campos que
  `wordpress.mappers.ts` espera.
- `release.yml` despliega a Cloudflare Workers al publicar un tag `vX.Y.Z`,
  sin pasos manuales.
- `https://www.luisdiegoguillen.com` sirve el frontend Astro con contenido
  real de WordPress, HTTPS activo, sin contenido mixto.
- El cliente publica una pieza real desde WordPress Admin y aparece en el
  sitio sin intervención del repositorio.
- `docs/guia-wordpress-hostgator.md` y `BACKLOG_DESPLIEGUE.md` ya no
  contradicen la arquitectura real (Astro + Cloudflare, no React/Vite ni
  Vercel-only).
