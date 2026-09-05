# Documento de entrega — Sitio de Luis Diego Guillén

Punto de entrada único para la entrega del proyecto (BKL-10). Consolida y
enlaza la documentación técnica ya existente y registra lo que faltaba: el
inventario de accesos y responsables, el plan de mantenimiento y la cadencia
de revisión.

**Dos audiencias:**

- **Cliente (Luis Diego)** — lee las secciones 1, 3 y 5.1. Publica contenido;
  no necesita tocar código ni infraestructura.
- **Responsable técnico** — lee todo. Mantiene la plataforma (deploys, DNS,
  backups, actualizaciones).

> **Credenciales:** este documento **no contiene contraseñas**. Las contraseñas
> de producción viven **únicamente en el gestor de contraseñas acordado**.
> `GUIA_CORTE_PRODUCCION.md` (archivo local, fuera del repositorio) contiene
> solo usuarios y URLs de acceso: sus contraseñas en texto plano se retiraron
> (`BKL-16`). Aquí solo se registran cuentas, proveedores y responsables.

> **Estado verificado:** el 4 de septiembre de 2026 se corrió una verificación
> de 10 dimensiones contra el despliegue real. Resultados, evidencia y
> pendientes en
> [`docs/verificacion-entrega-2026-09-04.md`](docs/verificacion-entrega-2026-09-04.md).
> **Ese informe manda sobre este documento si se contradicen.**

---

## 1. Qué se entrega — arquitectura multi-proveedor

El sitio **no está todo en un solo proveedor**. Es una arquitectura repartida,
y así fue diseñada. Confundir esto complica renovaciones, soporte y cambios de
DNS más adelante.

| Pieza | Qué es | Proveedor | URL |
|-------|--------|-----------|-----|
| **Frontend** | El sitio que ve el público (Astro SSR) | **Cloudflare Workers** | `https://www.luisdiegoguillen.com` |
| **CMS** | WordPress headless donde el cliente escribe | **HostGator** | `https://cms.luisdiegoguillen.com` |
| **DNS** | Nameservers y registros del dominio | **Cloudflare** | zona `luisdiegoguillen.com` |
| **Registrador del dominio** | Titularidad y renovación del dominio | **GoDaddy** | — |
| **Correo** | Buzón `info@luisdiegoguillen.com` | **Microsoft 365 / Exchange Online** | `https://outlook.office.com` |
| **Código** | Repositorio y CI/CD | **GitHub** | repo del proyecto |

**HostGator aloja únicamente el CMS.** El frontend no puede ir a HostGator:
necesita renderizado en servidor (SSR) y proxy a la REST API de WordPress, que
el hosting compartido no ofrece. El `docker-compose.wordpress.yml` del
repositorio es **solo entorno de desarrollo local** — no se despliega en
ningún servidor de producción.

Detalle de la arquitectura: [`HOSTING.md`](HOSTING.md) y
[`BACKLOG_DESPLIEGUE.md`](BACKLOG_DESPLIEGUE.md) (sección "Arquitectura
objetivo").

---

## 2. Inventario de accesos y responsables

Registra quién controla cada cuenta. **Completar los campos marcados
`(confirmar)`** antes de cerrar la entrega — son los que no constan en la
documentación del repositorio.

| Servicio | Aloja | Cuenta / usuario | Responsable actual | Credenciales en |
|----------|-------|------------------|--------------------|-----------------|
| Cloudflare | Frontend, DNS, KV, Turnstile, analítica | `javier25arojas@gmail.com` | Javier (desarrollo) | Gestor de contraseñas |
| HostGator | WordPress CMS | cuenta cPanel del hosting | (confirmar titular) | Gestor / `GUIA_CORTE_PRODUCCION.md` |
| GoDaddy | Registro del dominio | Cuenta del cliente (verificado en vivo 2026-09-04) | **Luis Diego Guillén** — contacto `luisdiego.guillen@gmail.com`, Cartago, Costa Rica | Gestor del cliente |
| Microsoft 365 | Correo del dominio | `info@luisdiegoguillen.com` | Cliente | Gestor del cliente |
| GitHub | Código + GitHub Actions | repo del proyecto | Javier (desarrollo) | — |
| Google Search Console | Indexación y estado en Google | `javier25arojas@gmail.com` (propiedad de dominio verificada 2026-09-04) | Javier (desarrollo) | — |
| WordPress (admin técnico) | Mantenimiento del CMS | `diegoeditor` (rol Administrator) | Responsable técnico | Gestor de contraseñas |
| WordPress (editorial) | Publicar contenido | `diego` — `luisdiego.guillen+editor@gmail.com` (rol Editor) | Cliente | El cliente definió la suya |

### Decisión de handoff pendiente (importante)

**GoDaddy ya está resuelto**: verificado en vivo (2026-09-04, sesión iniciada
como el cliente) que la cuenta es del cliente, no del desarrollador.

Sigue pendiente para **Cloudflare, GitHub y el widget de Turnstile**, que
están bajo **cuentas personales del desarrollador**
(`javier25arojas@gmail.com`). Antes de considerar la entrega cerrada hay que
**acordar explícitamente** una de dos opciones:

- **(a) El desarrollador sigue administrando** esa parte como servicio
  continuo (definir alcance, costo y tiempo de respuesta), o
- **(b) Se transfiere la titularidad** al cliente: crear cuenta de Cloudflare a
  nombre del cliente y mover la zona/Worker/KV/Turnstile, y dar acceso al repo
  de GitHub.

Esta decisión **no está tomada** y condiciona qué pasa si el desarrollador deja
de estar disponible. Es la última pieza real de la entrega.

---

## 3. Cómo publica el cliente

Guía paso a paso: [`docs/wordpress/editorial-guide.md`](docs/wordpress/editorial-guide.md).

Referencia de campos por tipo de contenido (los 5 tipos de contenido más la
página de ajustes del sitio, con sus campos ACF):
[`docs/guia-wordpress-hostgator.md`](docs/guia-wordpress-hostgator.md) sección 4.

Resumen:

- El cliente entra a `https://cms.luisdiegoguillen.com/wp-admin` con su usuario
  **Editor** (`diego`).
- Crea contenido en el tipo correcto (`articulo`, `publicacion`, `podcast`,
  `multimedia`, `resena`), completa los campos y publica.
- El sitio público (`www.luisdiegoguillen.com`) refleja el cambio en **hasta 5
  minutos** (caché de borde), **sin necesidad de un nuevo deploy** — el
  frontend lee WordPress en vivo.

### Publicación supervisada (criterio de aceptación)

Antes de cerrar la entrega, acompañar al cliente en **una publicación
completa** de principio a fin:

1. El cliente crea un `articulo` real (título, resumen, cuerpo, imagen
   destacada, campos ACF) y lo publica.
2. Verificar juntos que aparece en `https://www.luisdiegoguillen.com/articulos`
   y en su página de detalle `.../articulos/<slug>`.
3. Confirmar que el cliente sabe volver a borrador y programar a futuro.

---

## 4. Mantenimiento

### 4.0. Fechas operativas (verificadas el 2026-09-04)

Anotar estas tres fechas en un calendario con aviso previo. Son los únicos
vencimientos que pueden tumbar el sitio entero.

| Elemento | Vence | Renovación |
|----------|-------|------------|
| **Registro del dominio** `luisdiegoguillen.com` | **2027-08-08** | Manual/automática en **GoDaddy** — ver §4.4 |
| Certificado SSL frontend (`www`) | 2026-12-02 | Automática (Cloudflare Universal SSL) |
| Certificado SSL CMS (`cms`) | 2026-11-29 | Automática (AutoSSL HostGator, Let's Encrypt) |

Nameservers actuales: `marty.ns.cloudflare.com` y `zelda.ns.cloudflare.com`.

### 4.1. Backups

**CMS (WordPress en HostGator):**

- HostGator ejecuta un **"Basic Backup / Weekly"** que cubre toda la cuenta,
  incluido `cms.luisdiegoguillen.com`.
- **Restauración:** desde cPanel → Backups. Para una restauración completa o si
  el backup semanal no basta, abrir ticket con soporte de HostGator.
- **Recomendación:** antes de un cambio grande en WordPress (actualización mayor,
  cambio de plugins), tomar un backup manual desde cPanel.

**Lista de suscriptores (Cloudflare KV `SUBSCRIBERS`):**

Es dato de negocio del cliente y **el backup de HostGator no la cubre**. Si se
borra el namespace, la lista se pierde entera. Exportarla periódicamente:

```bash
wrangler kv key list --binding=SUBSCRIBERS --remote
```

Guardar la salida (JSON/CSV) donde el cliente la controle. Cadencia sugerida:
con cada revisión de mantenimiento mensual.

### 4.2. Actualizaciones (CMS)

- WordPress core y los plugins tienen **actualizaciones automáticas activadas**.
- El plugin **Limit Login Attempts Reloaded** protege el login (4 intentos,
  bloqueo escalado, aviso por correo).
- **Revisar manualmente** tras una actualización mayor de WordPress que el
  `wp-admin` y el frontend siguen funcionando (checklist §5.3 de
  `docs/guia-wordpress-hostgator.md`).

### 4.3. Certificados SSL

- **`cms.luisdiegoguillen.com`** (HostGator): AutoSSL de HostGator emite y
  **renueva solo** el certificado Let's Encrypt. No requiere acción manual.
- **`www.luisdiegoguillen.com`** (Cloudflare): SSL gestionado por Cloudflare en
  el borde, **automático**. No requiere acción manual.

### 4.4. Renovación del dominio

- El dominio `luisdiegoguillen.com` está registrado en **GoDaddy**, a nombre
  del cliente. La renovación (anual) se hace **en GoDaddy**, no en Cloudflare
  ni HostGator.
- **Riesgo crítico:** si el dominio caduca, se cae todo (frontend, CMS y
  correo).
- **Verificado en vivo (2026-09-04)**, en `account.godaddy.com/subscriptions`:
  renovación automática **activada** (fecha de próxima renovación 8/8/2027,
  coincide con el vencimiento del registro) y método de pago (MasterCard
  terminada en 5347) vigente hasta 6/2028 — **no vence antes** de la próxima
  renovación. No hace falta ninguna acción.

### 4.5. Cadencia de mantenimiento y revisión post-lanzamiento *(a acordar)*

Propuesta a confirmar con el cliente:

- **Revisión post-lanzamiento:** una revisión conjunta **2 semanas** después de
  cargar el contenido real (formularios, analítica, enlaces, SEO).
- **Mantenimiento mensual:** confirmar backups, aplicar actualizaciones
  pendientes, revisar el panel de analítica de Cloudflare y el buzón del
  formulario de contacto.
- **Anual:** confirmar la renovación del dominio antes de su fecha de
  vencimiento.

Registrar aquí la frecuencia y el responsable una vez acordados: _________________

---

## 5. Cómo cambiar la configuración

### 5.1. Frontend (Cloudflare Workers)

- **Publicar cambios:** ejecutar manualmente el workflow **Deploy Cloudflare**
  en GitHub Actions, o `pnpm run deploy:cloudflare` en local. Detalle:
  [`DEPLOY_CLOUDFLARE.md`](DEPLOY_CLOUDFLARE.md).
- **Rollback:** `wrangler rollback` (revierte al deploy anterior sin
  recompilar). Detalle: `DEPLOY_CLOUDFLARE.md` §9.
- **Variables y secretos** (CMS URL, Turnstile, correo, KV): `DEPLOY_CLOUDFLARE.md`
  §2 y §8.

### 5.2. CMS (WordPress en HostGator)

- **Contenido:** desde `wp-admin` (ver sección 3).
- **Modelo de contenido y campos** (código, no UI):
  `wordpress-config/mu-plugins/site-content.php`.
- **Relay del formulario de contacto:**
  `wordpress-config/mu-plugins/contact-relay.php`.

### 5.3. DNS (Cloudflare)

- Todos los registros se gestionan en el **dashboard de Cloudflare** → zona
  `luisdiegoguillen.com` → DNS.
- **No mover** los registros de Microsoft 365 (MX, SPF, autodiscover, DKIM) sin
  cuidado: romperlos deja sin correo a todo el dominio. Snapshot de referencia
  en `GUIA_CORTE_PRODUCCION.md`.

---

## 6. Estado de entrega

Basado en la verificación del 2026-09-04 (informe completo en
[`docs/verificacion-entrega-2026-09-04.md`](docs/verificacion-entrega-2026-09-04.md)).

**Confirmado con evidencia — no hay que rehacerlo:**

- DNS delegado a Cloudflare con candados anti-secuestro; apex redirige 301 a
  `www`; certificados válidos en ambos hosts; TLS 1.3; caché de borde
  funcionando; build, tests y type-check en verde; los bindings del Worker
  existen en producción; los endpoints de formularios **rechazan
  correctamente** todos los caminos de abuso probados (captcha ausente,
  captcha inválido, CSRF, método incorrecto).

**Corregido en código y desplegado (verificado en vivo, 2026-09-05):**

- `© 1970` en el pie de todas las páginas (el reloj de Workers está congelado
  durante la carga del módulo; ahora se calcula por petición).
- Cifras de trayectoria y novedades **inventadas** que estaban publicadas a
  nombre del autor: retiradas; sus bloques se ocultan mientras estén vacíos.
- Enlace del hero de la portada que llevaba a un **404**: ahora no enlaza si el
  contenido destacado no existe.
- `/podcasts`, `/multimedia` y `/resenas` aparecían **en blanco**: ahora
  muestran un estado vacío honesto.
- Cabeceras de endurecimiento (`X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy`) en todas las respuestas HTML.

**Resuelto (verificado en vivo, 2026-09-04/05):**

- **GoDaddy es del cliente**, no del desarrollador — titular Luis Diego
  Guillén. Renovación automática activada, tarjeta vigente hasta después del
  próximo vencimiento (§4.4). No requiere ninguna acción.
- **"Always Use HTTPS" activado en Cloudflare (2026-09-05).** Además de
  cifrar todo el tráfico, corrigió un bug real encontrado en el repaso final:
  `http://luisdiegoguillen.com` (apex sin `www`, sin cifrar) devolvía **403**
  en vez de redirigir, porque el Worker solo tiene ruta para `www` y la
  Redirect Rule del apex solo dispara con esquema `https`. Verificado con
  `curl -L`: la cadena completa (`http` apex → `https` apex → `https www`)
  ahora resuelve en 200.
- **Enumeración de usuarios y XML-RPC cerrados en el CMS (2026-09-05).**
  Plugin propio `LDG CMS Hardening` (un solo archivo, sin dependencias
  externas) instalado y activado en `wp-admin`: oculta el endpoint REST
  `/wp/v2/users` (ahora 404) y desactiva XML-RPC (`wp.getUsersBlogs` y
  similares devuelven "XML-RPC services are disabled on this site.", cierra
  la vía de fuerza bruta). `system.listMethods` sigue respondiendo por
  diseño de WordPress — es solo introspección, no autentica. Verificado que
  el resto de la REST API (`/wp-json/`, CPTs) y el frontend siguen en 200;
  el sitio headless nunca dependió de `wp/v2/users` ni de
  `_embedded.author`.

**Bloquea la entrega — requiere una persona:**

- **Decisión de titularidad de Cloudflare/GitHub/Turnstile** (§2) — sigue
  bajo cuenta del desarrollador; GoDaddy ya no forma parte de este punto.
- **Enviar los formularios desde un navegador real** y confirmar que el correo
  llega al buzón. Es la única prueba que descarta un `TURNSTILE_SECRET` mal
  configurado: ese fallo daría el mismo error que un token inválido y sería
  invisible desde fuera, afectando a todos los usuarios.
- Completar los campos `(confirmar)` del inventario (§2) y los contactos de
  soporte (§7.2).
- Decidir cómo se entrega al cliente el contenido de
  `GUIA_CORTE_PRODUCCION.md` (snapshot de DNS y rollback), hoy fuera del repo.
- Reescribir la **guía editorial**: en su estado actual no alcanza para que el
  cliente publique solo (§3).
- Acordar la cadencia de mantenimiento (§4.5) y hacer la publicación
  supervisada (§3).

**Responsabilidad del cliente, después de la entrega:**

- **Contenido real** (`BKL-11`): el cliente lo carga en WordPress siguiendo la
  guía editorial. **Aviso:** hoy el sitio es público y su catálogo está vacío.
- **Imágenes reales** (`BKL-12`): el cliente aporta las portadas y la pieza
  gráfica de marca (1200×630). **La imagen `og:image` por defecto no es tarea
  del cliente**: se declara en `Layout.astro` y la crea el responsable técnico;
  sin ella, cualquier enlace del sitio se comparte en redes sin imagen.

---

## 7. Si algo falla

Con cinco proveedores distintos, lo primero es **identificar cuál falla**. El
árbol de abajo lleva del síntoma al proveedor correcto en un paso.

### 7.1. Triaje rápido

| Síntoma | Qué está fallando | Primera acción |
|---------|-------------------|----------------|
| `www.luisdiegoguillen.com` no carga o da error | Frontend (Worker) o DNS | `wrangler rollback` para volver al deploy anterior (§5.1). Si tampoco responde el apex, revisar el estado de la zona en Cloudflare |
| El sitio carga pero **sin contenido** (listados vacíos) | CMS caído o inalcanzable | Abrir `https://cms.luisdiegoguillen.com/wp-json/wp/v2/articulo`. Si no responde, es HostGator |
| No se puede entrar a `wp-admin` | WordPress / HostGator | Comprobar bloqueo por intentos de login (Limit Login Attempts). Si persiste, soporte de HostGator |
| **No llegan** los correos del formulario | Relay del CMS o entrega a M365 | Revisar Correo no deseado y cuarentena en M365. Luego el relay y el SPF de `cms` (§5.2) |
| No llega el correo **normal** del dominio | Microsoft 365 | Verificar los registros MX en Cloudflare. **No tocarlos sin el snapshot** |
| Nadie ve el sitio tras un cambio de DNS | Zona / nameservers | Rollback de nameservers (§7.3) |
| Certificado vencido o aviso de "no seguro" | Cloudflare (www) o HostGator (cms) | Ver fechas en §4.0; ambos renuevan solos, si no, soporte del proveedor |

### 7.2. Contactos y cuentas de soporte

**Completar antes de entregar** — solo quien tiene las cuentas puede rellenarlo:

| Proveedor | Qué cubre | Cuenta con la que se abre ticket | Soporte |
|-----------|-----------|----------------------------------|---------|
| Cloudflare | Frontend, DNS, KV, Turnstile | (completar) | dash.cloudflare.com → Support |
| HostGator | WordPress / CMS, correo del relay | (completar) | Chat y tickets en el portal de HostGator |
| GoDaddy | Registro y renovación del dominio | Cuenta del cliente (Luis Diego Guillén) | Portal de GoDaddy |
| Microsoft 365 | Buzón `info@luisdiegoguillen.com` | (completar) | admin.microsoft.com |
| GitHub | Código y despliegues | (completar) | — |

**A quién se llama primero:** (completar — nombre, teléfono/correo y horario del
responsable técnico).

### 7.3. Rollback de nameservers

Vuelta atrás del corte a producción, si hiciera falta deshacerlo:

1. Entrar a **GoDaddy** → dominio `luisdiegoguillen.com` → Nameservers.
2. Reemplazar los de Cloudflare (`marty` / `zelda`) por los **nameservers
   anteriores**, cuyo valor exacto está en el snapshot de
   `GUIA_CORTE_PRODUCCION.md`, sección "Snapshot de DNS actual (pre-corte)".
3. Propagación esperada: el TTL de la delegación es de **6 horas**; contar hasta
   48 h para resolvers con caché larga.
4. Al volver atrás se pierden los registros creados en Cloudflare: hay que
   recrear MX, SPF, autodiscover y DKIM de Microsoft 365 en el DNS anterior, o
   **el correo del dominio se cae**. El snapshot los tiene todos.

> **Pendiente de la entrega:** `GUIA_CORTE_PRODUCCION.md` está excluido del
> repositorio, así que hoy este procedimiento depende de un archivo que el
> cliente no tiene. Hay que decidir por qué vía se le entrega (ver §6).

## Referencias

- Arquitectura y hosting: [`HOSTING.md`](HOSTING.md)
- Despliegue del frontend: [`DEPLOY_CLOUDFLARE.md`](DEPLOY_CLOUDFLARE.md)
- WordPress en HostGator y campos por tipo: [`docs/guia-wordpress-hostgator.md`](docs/guia-wordpress-hostgator.md)
- Guía editorial: [`docs/wordpress/editorial-guide.md`](docs/wordpress/editorial-guide.md)
- Corte a producción y snapshot de DNS: `GUIA_CORTE_PRODUCCION.md` (local)
- Backlog completo: [`BACKLOG_DESPLIEGUE.md`](BACKLOG_DESPLIEGUE.md)
