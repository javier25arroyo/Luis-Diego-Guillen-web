# Master Plan — Migración de DNS a Cloudflare para luisdiegoguillen.com

> **Documento único y operativo**. Contiene: contexto, inventario DNS, guía de
> 12 tareas secuenciales con checklists por plataforma, rollback, riesgos y HITL
> pendientes. Reemplaza a los archivos separados de spec, plan, inventario y
> guía operativa.
>
> **Fecha del plan**: 2026-08-29 (actualizado 2026-08-30 con corrección HostGator).
> **Dominio**: `luisdiegoguillen.com`.
> **Hostname canónico**: `https://www.luisdiegoguillen.com`.
> **Apex**: redirige 301 a `www`.
> **CMS**: `https://cms.luisdiegoguillen.com` (WordPress headless en HostGator).
> **Frontend**: Astro SSR en Cloudflare Workers (`luis-diego-guillen`).
> **Worker preview**: `https://luis-diego-guillen.javier25arojas.workers.dev`.

---

## 1. Contexto y principios

### 1.1 Resumen ejecutivo

Este plan describe cómo ejecutar el corte de DNS de `luisdiegoguillen.com` desde
los nameservers actuales (**HostGator cPanel**) a los de Cloudflare, y dejar
toda la pila productiva operativa:

- Frontend Astro SSR en Cloudflare Workers (`www.luisdiegoguillen.com`).
- WordPress headless en `cms.luisdiegoguillen.com` (HostGator).
- Email Sending, Turnstile, KV, Cache Rule de borde.

### 1.2 Principios

1. **El DNS no se toca hasta que todo lo demás esté validado.** El inventario
   DNS es bloqueante de cualquier cambio.
2. **El sitio actual (`www` con Elementor) es descartable** (`BKL-02`, `BKL-08`),
   pero se respalda por seguridad antes de cualquier acción irreversible.
3. **WordPress se aísla en `cms.`**, no en el dominio principal.
4. **El apex redirige a `www` con 301** mediante Redirect Rule de Cloudflare,
   no con un Worker dedicado.
5. **`cms` se publica en DNS only (nube gris)** — proxied rompería el certificado
   HTTPS de HostGator.
6. **Tres tipos de rollback diferenciados**: Worker (`wrangler rollback`), DNS
   (restaurar NS en cPanel de HostGator), zona Cloudflare (sacar la zona).
7. **No se corta a producción con contenido de muestra**, imágenes placeholder ni
   formularios sin validar.

### 1.3 Arquitectura objetivo

```
                           Cloudflare (zona luisdiegoguillen.com)
                           ┌─────────────────────────────────────┐
                           │  luisdiegoguillen.com (apex)        │
                           │     └─ Redirect Rule → www (301)    │
                           │                                     │
 Visitante ──DNS──>  www.luisdiegoguillen.com ──► Worker "luis-diego-guillen"
                           │                       (Astro SSR, KV, Email)
                           │                                     │
                           │  cms.luisdiegoguillen.com ──► HostGator (DNS only)
                           └─────────────────────────────────────┘
                                                        │
                                                        ▼
                                          WordPress headless (REST API)
```

### 1.4 Estado actual relevante

> **Corrección post-inventario**: el dominio **no está delegado a GoDaddy**;
> los nameservers autoritativos reales son `ns6303.hostgator.com` y
> `ns6304.hostgator.com`. El cambio de NS y los rollbacks se ejecutan en
> **cPanel de HostGator**, no en GoDaddy. El dominio puede estar *registrado*
> en GoDaddy, pero está *delegado* a HostGator.
>
> **Correo corporativo**: Microsoft 365 / Exchange Online. Confirmado por el
> cliente (`info@luisdiegoguillen.com` se gestiona desde Outlook). El inventario
> (MX a `outlook.com`, SPF, DKIM `selector1._domainkey`, TXT `MS=`, CNAME
> `autodiscover → autodiscover.outlook.com`) es correcto y se preserva
> byte-a-byte.

- Worker `luis-diego-guillen` desplegado en
  `https://luis-diego-guillen.javier25arojas.workers.dev`.
- Variables de GitHub Actions configuradas:
  `VITE_CMS=wordpress`,
  `VITE_WORDPRESS_API_URL=https://cms.luisdiegoguillen.com/wp-json/wp/v2`,
  `VITE_TURNSTILE_SITEKEY`,
  `SITE_URL=https://www.luisdiegoguillen.com`.
- Secrets de GitHub Actions configurados:
  `CLOUDFLARE_API_TOKEN`,
  `CLOUDFLARE_ACCOUNT_ID`.
- Bindings runtime en `wrangler.jsonc`:
  `EMAIL`,
  `SUBSCRIBERS` (KV `866bf1c2438b44d3a898f1e4771e16d8`),
  `SESSION` (KV `0a0d99f9f2cf4ebc9ced597412a3e1df`).

---

## 2. Inventario DNS actual (HostGator)

> **Origen de captura**: DNS-over-HTTPS contra `dns.google` + `Resolve-DnsName`
> local el 2026-08-29. `dig` no estaba disponible en el equipo Windows.

### 2.1 NS originales (para rollback)

```
ns6303.hostgator.com.
ns6304.hostgator.com.
```

- TTL: 21600 s.
- SOA: `ns6303.hostgator.com. root.gator3152.hostgator.com. 2026082101 86400 7200 3600000 86400`.
- Acción en rollback: restaurar estos dos NS como custom nameservers en cPanel de HostGator.

### 2.2 Registros del apex (`luisdiegoguillen.com`)

| Tipo | Valor | TTL | Acción |
|---|---|---|---|
| A | `192.254.185.140` | 14400 | Preservar en Cloudflare (proxied; Redirect Rule manejará el apex). |
| AAAA | no existe | — | No aplica. |
| MX | `0 luisdiegoguillen-com.mail.protection.outlook.com.` | 3600 | **Preservar byte-a-byte**. M365 / Exchange Online. |
| TXT | `v=spf1 include:spf.protection.outlook.com -all` | 3600 | **Preservar byte-a-byte**. SPF de M365. |
| TXT | `MS=msXXXXXXX` | 3600 | **Preservar byte-a-byte**. Verificación de dominio M365. |
| SOA | `ns6303.hostgator.com. root.gator3152.hostgator.com. 2026082101 ...` | 21600 | No se replica manualmente en Cloudflare. |
| NS | `ns6303.hostgator.com.`, `ns6304.hostgator.com.` | 21600 | Reemplazar por los NS que asigne Cloudflare. |
| CAA | no existe | — | Añadir `0 issue "letsencrypt.org"` en Cloudflare. |

### 2.3 Registros de `www.luisdiegoguillen.com`

| Tipo | Valor | TTL | Acción |
|---|---|---|---|
| CNAME | `luisdiegoguillen.com.` | 14400 | Reemplazar por `luis-diego-guillen.javier25arojas.workers.dev` (proxied). |
| AAAA | no existe | — | No aplica. |
| TXT | no existe | — | No aplica. |

### 2.4 Registros de correo (subdominios críticos)

| Subdominio | Tipo | Valor | TTL | Acción |
|---|---|---|---|---|
| `autodiscover` | CNAME | `autodiscover.outlook.com.` | 3600 | **Preservar byte-a-byte**. Crítico para Outlook/ActiveSync. |
| `mail` | A | `192.254.185.140` | 14400 | Preservar por defecto. Decisión del cliente. |
| `webmail` | CNAME | `luisdiegoguillen.com.` | 14400 | Preservar por defecto. Decisión del cliente. |
| `ftp` | CNAME | `luisdiegoguillen.com.` | 14400 | Preservar por defecto. Decisión del cliente. |
| `webdisk` | A | `192.254.185.140` | 14400 | Preservar por defecto. Decisión del cliente. |

### 2.5 Registros DKIM (Microsoft 365)

| Selector | Tipo | Valor | Acción |
|---|---|---|---|
| `selector1._domainkey` | CNAME | `selector1-luisdiegoguillen-com._domainkey.eg6y2whclure8o8cxgeonq9lqh8.onmicrosoft.com.` | Preservar. |
| `selector1-luisdiegoguillen-com._domainkey.eg6y2whclure8o8cxgeonq9lqh8.onmicrosoft.com` | TXT | `v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAy4aaOqMa57zIUNcsf/M9fkCqtevlHwZt/vy8NmsbnYe4om2k1w0/+usleoud4NWS+HBTfIEJ/QJhp4cHlzF3WdKuzenETv/11PM8NwK2myj5IjR8qy47VmDHVEInoCM1kVJItYLZ5JYew2Xxvdb0xbAPTliUB3dFvrQJGJJFR34FKkGSCYL73GqKnUOLoSjdwe/nsG0/Kso1YNB96dYzBmhsKQlPwVIKOm38a9kX++6aYHXBjlLEr9hde6Cwn5erQarab0Vh7AjVXGdMhtits0sefp0TD+vDgCTm0tLjBZdDZW0CEf15QGfHExJ8ixtuIg/O0eDN855DpsWD6Un49QIDAQAB;` | **Preservar byte-a-byte**. Clave RSA-2048. |
| `selector2._domainkey` | CNAME | `selector2-luisdiegoguillen-com._domainkey.eg6y2whclure8o8cxgeonq9lqh8.onmicrosoft.com.` | Preservar. |

### 2.6 Registros DMARC

| Nombre | Tipo | Estado | Acción |
|---|---|---|---|
| `_dmarc` | TXT | **No existe** | Añadir tras el corte. Recomendación: `v=DMARC1; p=none; rua=mailto:dmarc-reports@luisdiegoguillen.com; pct=100`. Confirmar dirección `rua` con el cliente. |

### 2.7 Subdominios del proyecto nuevo (a crear en Cloudflare)

| Subdominio | Tipo | Destino | Proxy | Notas |
|---|---|---|---|---|
| `cms` | A | IP del servidor HostGator (`192.254.185.140` si es el mismo) | **DNS only (gris)** | Si se proxied, rompe HTTPS de HostGator. |

### 2.8 Decisiones del inventario

- **NS originales**: preservar `ns6303/6304.hostgator.com` para rollback.
- **MX, SPF, MS=, DKIM**: preservar byte-a-byte.
- **DMARC**: no existe; añadir tras el corte con `p=none`.
- **CAA**: no existe; añadir `0 issue "letsencrypt.org"`.
- **`cms`**: crear en Cloudflare como A → IP HostGator, DNS only.
- **Legacy `mail`, `webmail`, `ftp`, `webdisk`**: preservar por defecto hasta confirmación del cliente.
- **Subdominios M365 (`sip`, `lyncdiscover`, etc.)**: no recrearlos manualmente.

---

## 3. Guía operativa — 12 tareas secuenciales

> Cada tarea incluye: objetivo, plataforma(s), checklist de acciones para
> ejecutar en el momento, verificaciones y criterio de cierre. No avanzar a la
> siguiente tarea sin marcar todos los items.

---

### Tarea 1 — Inventario DNS (screenshot + verificación)

**Objetivo**: tener una captura exacta del estado DNS actual en HostGator.

**Plataformas**: cPanel de HostGator + PowerShell.

#### Checklist

- [ ] **cPanel de HostGator** → `Domains` → `Zone Editor`.
- [ ] Tomar **screenshot** completo de todos los registros DNS de `luisdiegoguillen.com`.
- [ ] Guardar screenshot fuera del repo (ej. `~/dns-inventory/luisdiegoguillen.com-2026-08-30.png`).
- [ ] Verificar que el inventario de la sección 2 coincide con la captura. Si hay discrepancias, corregir este documento.
- [ ] **PowerShell**: ejecutar y confirmar valores:

```powershell
irm "https://dns.google/resolve?name=luisdiegoguillen.com&type=NS" | ConvertFrom-Json | Select-Object -ExpandProperty Answer | Select-Object data
irm "https://dns.google/resolve?name=luisdiegoguillen.com&type=A" | ConvertFrom-Json | Select-Object -ExpandProperty Answer | Select-Object data
irm "https://dns.google/resolve?name=luisdiegoguillen.com&type=MX" | ConvertFrom-Json | Select-Object -ExpandProperty Answer | Select-Object data
irm "https://dns.google/resolve?name=luisdiegoguillen.com&type=TXT" | ConvertFrom-Json | Select-Object -ExpandProperty Answer | Select-Object data
irm "https://dns.google/resolve?name=www.luisdiegoguillen.com&type=CNAME" | ConvertFrom-Json | Select-Object -ExpandProperty Answer | Select-Object data
irm "https://dns.google/resolve?name=autodiscover.luisdiegoguillen.com&type=CNAME" | ConvertFrom-Json | Select-Object -ExpandProperty Answer | Select-Object data
irm "https://dns.google/resolve?name=selector1._domainkey.luisdiegoguillen.com&type=CNAME" | ConvertFrom-Json | Select-Object -ExpandProperty Answer | Select-Object data
irm "https://dns.google/resolve?name=selector2._domainkey.luisdiegoguillen.com&type=CNAME" | ConvertFrom-Json | Select-Object -ExpandProperty Answer | Select-Object data
```

#### Criterio de cierre
- [ ] Screenshot guardado.
- [ ] Inventario actualizado si era necesario.
- [ ] Valores DNS coinciden con la sección 2.

---

### Tarea 2 — Backup del sitio actual `www.luisdiegoguillen.com`

**Objetivo**: respaldar archivos y base de datos del WordPress Elementor actual.

**Plataformas**: cPanel de HostGator + tu máquina local.

#### Checklist

- [ ] **cPanel → Files → File Manager**.
- [ ] Navegar al `Document Root` del dominio (normalmente `public_html/`).
- [ ] Seleccionar todos los archivos → `Compress` → `.zip` o `.tar.gz`.
- [ ] Descargar el archivo comprimido a `~/backups/www-elementor/YYYY-MM-DD/`.
- [ ] **cPanel → Databases → phpMyAdmin**.
- [ ] Seleccionar la base de datos del WordPress actual.
- [ ] `Export` → `Custom` → todas las tablas → formato `SQL` → `Go`.
- [ ] Guardar `db.sql` en la misma carpeta.
- [ ] **PowerShell local**: calcular hashes:

```powershell
New-Item -ItemType Directory -Force -Path "$HOME\backups\www-elementor\2026-08-30" | Out-Null
Get-FileHash "$HOME\backups\www-elementor\2026-08-30\files.tar.gz" -Algorithm SHA256 | Out-File "$HOME\backups\www-elementor\2026-08-30\files.tar.gz.sha256"
Get-FileHash "$HOME\backups\www-elementor\2026-08-30\db.sql" -Algorithm SHA256 | Out-File "$HOME\backups\www-elementor\2026-08-30\db.sql.sha256"
```

- [ ] Crear `docs/superpowers/specs/2026-08-29-backup-www-elementor/MANIFEST.md` con IP del servidor, hashes, tamaños, rutas y fecha.

#### Criterio de cierre
- [ ] Archivos y DB respaldados fuera del repo.
- [ ] Hashes SHA-256 calculados y guardados.
- [ ] `MANIFEST.md` creado.
- [ ] Sitio actual sigue accesible.

---

### Tarea 3 — Crear `cms.luisdiegoguillen.com` en HostGator

**Objetivo**: aprovisionar WordPress headless aislado para el CMS.

**Plataformas**: cPanel de HostGator + wp-admin del nuevo CMS.

#### Pre-chequeo DNS

```powershell
irm "https://dns.google/resolve?name=cms.luisdiegoguillen.com&type=A" | ConvertFrom-Json | Select-Object -ExpandProperty Answer   # debe ser null / vacío
irm "https://dns.google/resolve?name=luisdiegoguillen.com&type=A" | ConvertFrom-Json | Select-Object -ExpandProperty Answer     # debe ser 192.254.185.140
```

#### Checklist

- [ ] **cPanel → Domains → Subdomains**.
- [ ] Crear subdominio `cms` bajo `luisdiegoguillen.com`.
- [ ] **Document root**: asegurar que sea `/home/<usuario>/cms.luisdiegoguillen.com/` (NO `public_html/cms/`).
- [ ] **cPanel → Softaculous Apps Installer**.
- [ ] Instalar WordPress en `https://cms.luisdiegoguillen.com/`.
- [ ] Configurar:
  - Site Title: `CMS Luis Diego Guillén`.
  - Admin username: uno propio (nunca `admin`).
  - Admin password: generado, guardado en gestor de contraseñas.
  - Admin email: correo del técnico.
- [ ] **cPanel → Security → SSL/TLS Status**.
- [ ] Seleccionar `cms.luisdiegoguillen.com` → `Run AutoSSL`.
- [ ] Esperar certificado (segundos a 15 min).
- [ ] **wp-admin → Plugins → Add New**.
- [ ] Instalar y activar **UpdraftPlus**.
- [ ] `UpdraftPlus → Settings`:
  - Files backup schedule: `Weekly`.
  - Database backup schedule: `Daily`.
  - Retain scheduled backups: 2× la cadencia.
  - Remote storage: Google Drive / Dropbox / Amazon S3.
- [ ] `Backup Now` (forzar backup inicial) y confirmar que aparece en destino remoto.
- [ ] **wp-admin → Users → Add New**:
  - Username: `cliente-editor`.
  - Email: correo del cliente.
  - Password: generado, guardado en gestor de contraseñas.
  - Role: **Editor**.
- [ ] **wp-admin → Plugins → Add New**:
  - Instalar y activar **Limit Login Attempts Reloaded**.
  - Settings:
    - Allowed retries: `4`.
    - Lockout duration: `20 minutes`.
    - Email notifications: activado.
    - Notify admin after lockouts: `3`.
- [ ] **wp-admin → Plugins → Add New**:
  - Instalar y activar **Disable XML-RPC**.
- [ ] **wp-admin → Plugins → Add New**:
  - Instalar y activar **Advanced Custom Fields** (free).
  - Instalar y activar **Meta Box** (free).

#### Verificación

```powershell
irm https://cms.luisdiegoguillen.com/ -Method Head                    # 200 OK, HTTPS
irm https://cms.luisdiegoguillen.com/wp-login.php -Method Head        # 200 OK
irm https://cms.luisdiegoguillen.com/xmlrpc.php -Method POST -Body '<?xml version="1.0"?><methodCall><methodName>system.listMethods</methodName></methodCall>' -ContentType 'text/xml'  # 403 o 405
```

#### Criterio de cierre
- [ ] `https://cms.luisdiegoguillen.com` responde 200 con HTTPS válido.
- [ ] Login con `Editor` funciona (sin acceso a plugins/settings).
- [ ] Login con `Administrator` técnico funciona.
- [ ] UpdraftPlus backup inicial visible en destino remoto.
- [ ] XML-RPC devuelve 403/405.
- [ ] ACF y Meta Box activos.

---

### Tarea 4 — Desplegar contrato editorial (mu-plugin)

**Objetivo**: copiar `wordpress-config/mu-plugins/site-content.php` al CMS.

**Plataformas**: cPanel File Manager / SFTP + PowerShell.

#### Checklist

- [ ] **Local**: listar archivos del mu-plugin:

```powershell
Get-ChildItem "wordpress-config\mu-plugins\" -Recurse
```

- [ ] **cPanel → Files → File Manager**.
- [ ] Navegar a `cms.luisdiegoguillen.com/wp-content/`.
- [ ] Crear carpeta `mu-plugins/` si no existe.
- [ ] Subir `site-content.php` (y dependencias) a `wp-content/mu-plugins/`.
- [ ] **wp-admin del CMS** → `Plugins` → verificar que `site-content.php` aparece en "Must-Use".
- [ ] Esperar 30 segundos.
- [ ] **PowerShell**: verificar CPTs en REST:

```powershell
(irm 'https://cms.luisdiegoguillen.com/wp-json/wp/v2/' | ConvertFrom-Json).routes | Get-Member -MemberType NoteProperty | Select-Object Name
```

- [ ] Confirmar que aparecen: `articulo`, `publicacion`, `podcast`, `multimedia`, `resena`.
- [ ] **PowerShell**: verificar página de ajustes:

```powershell
irm 'https://cms.luisdiegoguillen.com/wp-json/wp/v2/pages?slug=ajustes-del-sitio' | ConvertFrom-Json
```

- [ ] **wp-admin → Articulos → Add New**:
  - Título: "Artículo de prueba DNS cutover".
  - Slug: `articulo-prueba-dns-cutover`.
  - Imagen destacada: cualquier JPG.
  - Campo ACF (ej. `subtitulo`): "Subtítulo de prueba".
  - Publicar.
- [ ] **PowerShell**: verificar artículo de prueba:

```powershell
irm 'https://cms.luisdiegoguillen.com/wp-json/wp/v2/articulo?slug=articulo-prueba-dns-cutover' | ConvertFrom-Json
```

- [ ] **PowerShell**: correr tests del repo contra el CMS:

```powershell
$env:VITE_WORDPRESS_API_URL = "https://cms.luisdiegoguillen.com/wp-json/wp/v2"
pnpm test
```

#### Criterio de cierre
- [ ] 5 CPTs en `/wp-json` con `show_in_rest=true`.
- [ ] Página `ajustes-del-sitio` expone ACF.
- [ ] Artículo de prueba devuelve título, slug, imagen destacada, ACF.
- [ ] `pnpm test` verde.

---

### Tarea 5 — Recursos runtime en Cloudflare

**Objetivo**: habilitar Email Sending, Turnstile secret, verificar KV.

**Plataformas**: PowerShell/Git Bash local + Cloudflare Dashboard.

#### Checklist

- [ ] **PowerShell**: verificar autenticación:

```powershell
wrangler whoami
```

- [ ] **PowerShell**: habilitar Email Sending:

```powershell
wrangler email sending enable luisdiegoguillen.com
```

- [ ] **Cloudflare Dashboard → Email → Sending**: confirmar que `luisdiegoguillen.com` aparece como Active.
- [ ] **PowerShell**: configurar Turnstile secret:

```powershell
wrangler secret put TURNSTILE_SECRET
```

- [ ] **PowerShell**: verificar KV:

```powershell
wrangler kv namespace list
```

- [ ] Confirmar IDs: `866bf1c2438b44d3a898f1e4771e16d8` y `0a0d99f9f2cf4ebc9ced597412a3e1df`.
- [ ] **GitHub**: Settings → Secrets and variables → Actions → Variables.
- [ ] Verificar que `VITE_TURNSTILE_SITEKEY` coincide con el widget de Cloudflare Turnstile.
- [ ] **Local**: crear/editar `.dev.vars` en la raíz del repo:

```
TURNSTILE_SECRET=<valor del secret>
```

- [ ] Verificar que `.dev.vars` está en `.gitignore`.
- [ ] **PowerShell**: probar preview local:

```powershell
pnpm run preview:cloudflare
```

#### Criterio de cierre
- [ ] Email Sending Active en Cloudflare.
- [ ] `TURNSTILE_SECRET` configurado.
- [ ] KV IDs coinciden con `wrangler.jsonc`.
- [ ] Sitekey público coherente.
- [ ] `.dev.vars` configurado y en `.gitignore`.
- [ ] `pnpm run preview:cloudflare` arranca sin pedir secret.

---

### Tarea 6 — Contenido e imágenes reales

**Objetivo**: reemplazar contenido de muestra por contenido real del autor.

**Plataformas**: wp-admin del CMS + repo local para imágenes.

#### Checklist

- [ ] Confirmar con el cliente: `VITE_CMS=wordpress` (recomendado).
- [ ] **wp-admin → Articulos**: eliminar artículos de muestra, crear los reales.
- [ ] **wp-admin → Publicaciones**: eliminar publicaciones de muestra, crear las reales.
- [ ] **wp-admin → Podcasts**: eliminar podcasts de muestra, crear los reales.
- [ ] **wp-admin → Multimedia**: eliminar piezas de muestra, crear las reales.
- [ ] **wp-admin → Reseñas**: eliminar reseñas de muestra, crear las reales (cada una con `url` real, no `#`).
- [ ] **Local**: conseguir retrato real del autor.
- [ ] Optimizar a WebP/AVIF, <250 KB.
- [ ] Guardar en `public/images/author/portrait.webp`.
- [ ] **Local**: conseguir/portadas para cada pieza real.
- [ ] Optimizar a WebP/AVIF, <200 KB.
- [ ] Guardar en `public/images/{articles,publications,podcasts,multimedia}/`.
- [ ] **Local**: crear `ogImage` por defecto (1200×630 px, <300 KB).
- [ ] Guardar en `public/images/og/default.webp`.
- [ ] **PowerShell**: verificar que no quedan URLs de muestra:

```powershell
Select-String -Path "src\data\constants.ts" -Pattern "url:\s*'#'"
# No debe devolver coincidencias.
```

- [ ] Obtener aprobación explícita del cliente del contenido publicado.

#### Criterio de cierre
- [ ] Ninguna pieza usa fecha/editorial/URL de muestra.
- [ ] `REVIEWS` sin `url: '#'`.
- [ ] Retrato real del autor.
- [ ] Cada pieza con imagen/portada real.
- [ ] `ogImage` por defecto.
- [ ] Cliente aprobó.

---

### Tarea 7 — Crear zona Cloudflare y mapear registros

**Objetivo**: replicar la zona DNS de HostGator en Cloudflare.

**Plataformas**: Cloudflare Dashboard + inventario DNS.

#### Checklist

- [ ] **Cloudflare Dashboard → Add a Site**.
- [ ] Escribir `luisdiegoguillen.com`.
- [ ] Seleccionar plan **Free**.
- [ ] Revisar registros importados uno por uno contra la sección 2.
- [ ] **DNS → Records**: añadir/ajustar:

| Nombre | Tipo | Destino | Proxy |
|---|---|---|---|
| `luisdiegoguillen.com` | A | `192.0.2.1` | Proxied (naranja) |
| `www` | CNAME | `luis-diego-guillen.javier25arojas.workers.dev` | Proxied |
| `cms` | A | `192.254.185.140` | **DNS only (gris)** |
| MX | MX | `0 luisdiegoguillen-com.mail.protection.outlook.com.` | N/A |
| SPF | TXT | `v=spf1 include:spf.protection.outlook.com -all` | N/A |
| M365 verify | TXT | valor completo del `MS=` | N/A |
| DKIM selector1 | TXT | clave RSA-2048 completa | N/A |
| `selector1._domainkey` | CNAME | valor del inventario | N/A |
| `selector2._domainkey` | CNAME | valor del inventario | N/A |
| `autodiscover` | CNAME | `autodiscover.outlook.com.` | N/A |
| CAA | CAA | `0 issue "letsencrypt.org"` | N/A |

- [ ] **Verificación byte-a-byte**: comparar carácter por carácter cada TXT/MX/CNAME M365 con la sección 2.
- [ ] Confirmar que `cms` tiene nube **gris** (DNS only).
- [ ] **NO** cambiar los NS en cPanel de HostGator todavía.

#### Verificación

```powershell
irm "https://dns.google/resolve?name=luisdiegoguillen.com&type=NS" | ConvertFrom-Json | Select-Object -ExpandProperty Answer | Select-Object data
# Debe seguir devolviendo ns6303/6304.hostgator.com
```

#### Criterio de cierre
- [ ] Zona existe en Cloudflare (plan Free).
- [ ] Registros coinciden con inventario.
- [ ] `cms` en DNS only.
- [ ] M365 byte-a-byte.
- [ ] NS de Cloudflare aún no comunicados a HostGator.

---

### Tarea 8 — Asociar Worker y reglas de borde

**Objetivo**: conectar `www` al Worker y desplegar Redirect Rule + Cache Rule.

**Plataformas**: Cloudflare Dashboard.

#### Checklist

- [ ] **Cloudflare Dashboard → Workers & Pages → luis-diego-guillen**.
- [ ] `Settings → Domains & Routes → Add Custom Domain`.
- [ ] Escribir `www.luisdiegoguillen.com` y confirmar.
- [ ] Verificar que aparece como Active.
- [ ] **Cloudflare Dashboard → Rules → Redirect Rules → Create rule**:
  - Name: `Apex → www`.
  - Match: `http.host eq "luisdiegoguillen.com"`.
  - Action: Dynamic redirect.
  - Expression: `concat("https://www.luisdiegoguillen.com", http.request.uri.path)`.
  - Status code: `301`.
  - Preserve query string: activado.
- [ ] **Cloudflare Dashboard → Caching → Cache Rules → Create rule**:
  - Name: `HTML y wp-json — respetar origin`.
  - Match: `(http.host eq "www.luisdiegoguillen.com")`.
  - Cache eligibility: `Eligible for cache`.
  - Edge TTL: `Respect origin TTL header`.

#### Criterio de cierre
- [ ] Custom Domain `www.luisdiegoguillen.com` Active.
- [ ] Redirect Rule `Apex → www` Active.
- [ ] Cache Rule Active.

---

### Tarea 9 — Smoke test end-to-end (pre-corte)

**Objetivo**: validar todo el flujo en `*.workers.dev` antes de tocar DNS.

**Plataformas**: Navegador + PowerShell + Cloudflare Dashboard.

> **Recordatorio**: `www.luisdiegoguillen.com` no se puede usar todavía porque
> el dominio no está delegado a Cloudflare.

#### Checklist

- [ ] **PowerShell**: confirmar último deploy:

```powershell
wrangler deployments list
```

- [ ] Si hay commits sin deploy:

```powershell
pnpm run deploy:cloudflare
```

- [ ] **Navegador**: abrir `https://luis-diego-guillen.javier25arojas.workers.dev/`.
- [ ] Portada carga con contenido real (no de muestra).
- [ ] Las 9 rutas del menú principal responden.
- [ ] Detalle por slug de artículo/publicación/podcast/multimedia carga con imagen destacada y ACF.
- [ ] Ruta inexistente devuelve 404 real:

```powershell
irm 'https://luis-diego-guillen.javier25arojas.workers.dev/articulos/no-existe' -Method Head
# Esperado: 404
```

- [ ] `/robots.txt` y `/sitemap-index.xml` responden.
- [ ] Verificar SEO/OG: en el código fuente, `og:url` y `canonical` apuntan a `https://www.luisdiegoguillen.com/`.
- [ ] **Chrome DevTools**: viewport 375×812 y 768×1024.
  - Sin overflow horizontal.
  - Sin texto ilegible.
  - Sin imágenes rotas.
  - Formularios usables.
- [ ] **Navegador**: abrir `/contacto`, completar, resolver Turnstile, enviar.
- [ ] Verificar que el correo llega a `SITE.email`.
- [ ] **Cloudflare Dashboard → Email → Sending**: verificar log del envío.
- [ ] **Navegador**: abrir `/suscribase`, enviar email, resolver Turnstile.
- [ ] **PowerShell**: verificar KV:

```powershell
wrangler kv key list --namespace-id 866bf1c2438b44d3a898f1e4771e16d8
```

- [ ] **Navegador**: forzar Turnstile inválido (DevTools) → debe devolver HTTP 400.
- [ ] **PowerShell**: verificar proxy REST:

```powershell
irm 'https://luis-diego-guillen.javier25arojas.workers.dev/wp-json/wp/v2/articulo?slug=articulo-prueba-dns-cutover' -Method Head
```

- [ ] **Navegador**: `https://cms.luisdiegoguillen.com/wp-admin` carga sin warnings de cert.
- [ ] **PowerShell**: verificar cache-control:

```powershell
(irm 'https://luis-diego-guillen.javier25arojas.workers.dev/' -Method Head).Headers['cache-control']
# Esperado: public, max-age=0, s-maxage=300, stale-while-revalidate=3600
```

#### Decisión GO/NO-GO
- [ ] **Todos verde → GO**.
- [ ] **Algún rojo → NO-GO**: corregir y repetir esta tarea.

---

### Tarea 10 — Cambio de NS en cPanel de HostGator

**Objetivo**: delegar `luisdiegoguillen.com` a Cloudflare.

**Plataformas**: Cloudflare Dashboard + cPanel de HostGator.

#### Checklist

- [ ] **Cloudflare Dashboard → zona luisdiegoguillen.com → Overview**.
- [ ] Anotar los 2 nameservers asignados (`xxxx.ns.cloudflare.com`, `yyyy.ns.cloudflare.com`).
- [ ] **cPanel → Domains → luisdiegoguillen.com → DNS Nameservers**.
- [ ] Seleccionar `Use custom nameservers`.
- [ ] Añadir los 2 NS de Cloudflare.
- [ ] Guardar.
- [ ] Verificar en cPanel que los NS activos son los de Cloudflare.
- [ ] **PowerShell**: verificar propagación:

```powershell
foreach ($resolver in @('1.1.1.1','8.8.8.8','9.9.9.9')) {
  Write-Host "=== $resolver ==="
  irm "https://dns.google/resolve?name=luisdiegoguillen.com&type=NS" | ConvertFrom-Json | Select-Object -ExpandProperty Answer | Select-Object data
}
```

- [ ] Activar monitor de uptime externo:
  - `https://www.luisdiegoguillen.com/` (esperado 200).
  - `https://cms.luisdiegoguillen.com/` (esperado 200).
  - `https://luisdiegoguillen.com/` (esperado 301).

#### Criterio de cierre
- [ ] cPanel muestra NS de Cloudflare.
- [ ] `dig`/`DoH` devuelve NS de Cloudflare desde resolvers públicos.
- [ ] Monitor de uptime activo.

---

### Tarea 11 — Ventana de observación 24 h

**Objetivo**: detectar y reaccionar a incidentes tras el corte.

**Plataformas**: PowerShell + Cloudflare Dashboard + monitor de uptime.

#### Checklist

- [ ] **PowerShell**: verificar 301 apex → www:

```powershell
irm https://luisdiegoguillen.com/ -Method Head
# Esperado: HTTP/2 301, location: https://www.luisdiegoguillen.com/
```

- [ ] **PowerShell**: verificar Worker en `www`:

```powershell
irm https://www.luisdiegoguillen.com/ -Method Head
# Esperado: 200 OK
```

- [ ] **PowerShell**: verificar Cache Rule HIT:

```powershell
(irm https://www.luisdiegoguillen.com/ -Method Head).Headers['cf-cache-status']   # MISS
(irm https://www.luisdiegoguillen.com/ -Method Head).Headers['cf-cache-status']   # HIT
```

- [ ] **wp-admin del CMS**: editar el subtítulo de un artículo.
- [ ] Esperar 5 min.
- [ ] **Navegador**: abrir el artículo en `www` → debe mostrar el cambio.
- [ ] **Navegador**: repetir smoke test de contacto y suscripción contra `www.luisdiegoguillen.com`.
- [ ] **PowerShell**: verificar CMS accesible:

```powershell
irm https://cms.luisdiegoguillen.com/wp-admin -Method Head
```

- [ ] **PowerShell**: revisar logs del Worker:

```powershell
wrangler tail
```

- [ ] Dejar monitor de uptime activo durante 24 h.

#### Criterio de cierre
- [ ] Worker accesible en `www` con contenido real.
- [ ] Apex redirige 301 a www.
- [ ] Cache Rule HIT verificado.
- [ ] CMS accesible con HTTPS.
- [ ] Formularios funcionan.
- [ ] 24 h sin alertas.

---

### Tarea 12 — Cierre de documentos

**Objetivo**: actualizar `BACKLOG_DESPLIEGUE.md`, `HOSTING.md`, `DEPLOY_CLOUDFLARE.md`.

**Plataformas**: Editor de texto local.

#### Checklist

- [ ] Abrir `BACKLOG_DESPLIEGUE.md`.
- [ ] Marcar como cerrados:
  - BKL-02 (backup).
  - BKL-03 (cms).
  - BKL-04 (mu-plugin).
  - BKL-06 (cache).
  - BKL-07 (pieza editorial).
  - BKL-09 (corte DNS).
  - BKL-13 (formularios).
- [ ] Actualizar "Decisiones pendientes":
  - `VITE_CMS` en el corte: wordpress | mdx.
  - BKL-14 (analítica): sigue abierta.
  - BKL-15 (automatizar deploy): sigue abierta.
- [ ] Abrir `HOSTING.md`.
- [ ] Añadir nota de estado actual con fecha del corte.
- [ ] Abrir `DEPLOY_CLOUDFLARE.md`.
- [ ] Marcar §5 (Custom Domain) como ejecutado en producción.
- [ ] Marcar §6 (Cache Rule) como ejecutado y verificado.
- [ ] (Opcional) Limpiar `docs/guia-wordpress-hostgator.md` si tiene referencias obsoletas a React/Vite/`dist/`.
- [ ] Añadir anexo de cierre al final de este documento (`2026-08-29-master-plan.md`) con:
  - Resultado (GO/NO-GO, fecha/hora del corte).
  - Tickets cerrados.
  - Decisiones tomadas.
  - Observaciones/pendientes.

#### Criterio de cierre
- [ ] Tickets marcados en `BACKLOG_DESPLIEGUE.md`.
- [ ] `HOSTING.md` y `DEPLOY_CLOUDFLARE.md` actualizados.
- [ ] Anexo de cierre añadido.
- [ ] `git status` limpio (no se commitea nada por convención del repo).

---

## 4. Rollback

### Tipo A — Rollback del Worker (`wrangler rollback`)

- **Cuándo**: el Worker publica contenido incorrecto/roto, pero DNS e infraestructura están sanos.
- **Cómo**:

```powershell
wrangler deployments list
wrangler rollback <deployment-id>
```

- **Validación**: repetir smoke test recortado (portada + 1 detalle + 1 formulario).

### Tipo B — Rollback de DNS (restaurar NS en cPanel de HostGator)

- **Cuándo**: zona de Cloudflare mal configurada (registros faltantes, Redirect Rule rota, CMS no resuelve, MX perdidos).
- **Cómo**:
  - cPanel → Domains → `luisdiegoguillen.com` → DNS Nameservers.
  - Restaurar `ns6303.hostgator.com` y `ns6304.hostgator.com`.
- **Validación**:

```powershell
irm "https://dns.google/resolve?name=luisdiegoguillen.com&type=NS" | ConvertFrom-Json | Select-Object -ExpandProperty Answer | Select-Object data
```

### Tipo C — Sacar la zona de Cloudflare

- **Cuándo**: Cloudflare inutilizable (cuenta suspendida, billing, error de plataforma).
- **Cómo**:
  - Cloudflare Dashboard → zona → Remove Site from Cloudflare.
  - Después, restaurar NS originales en cPanel (Tipo B).

### Tabla de decisión

| Síntoma | Rollback |
|---|---|
| Worker sirve HTML roto / 500 | A |
| `cf-cache-status` siempre MISS | Revisar Cache Rule; si no se arregla, A |
| Apex no redirige a www | Revisar Redirect Rule; si no se arregla, B |
| `cms` no resuelve | Revisar registro A; si no, B |
| MX/SPF/DKIM/DMARC perdidos y correo falla | B inmediato |
| Cloudflare caído / cuenta suspendida | C |
| Múltiples fallos / no estoy seguro | B |

---

## 5. Riesgos y ventana recomendada

### Riesgos principales

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| Inventario DNS incompleto (MX/SPF perdidos) | Baja | Alto | Paso 0 obligatorio; validación byte-a-byte |
| Worker mal asociado a www | Baja | Alto | Verificación en `*.workers.dev` antes del corte; rollback A |
| Cache Rule muy agresiva | Media | Medio | `s-maxage=300`; `Respect origin TTL`; verificar pieza nueva |
| Email Sending no onboarded | Baja | Medio | Tarea 5; smoke test de formularios |
| `cms` se proxieda por error | Media | Medio | Documentado; verificar nube gris |
| Caché de resolvers mantiene HostGator durante horas | Alta (normal) | Bajo | Ventana de observación 24 h; monitor |
| TXT/DKIM mal copiado | Baja | Alto | Paso 0 + verificación post-corte |

### Ventana recomendada

- **Día 1**: Tareas 1–6 (inventario, backup, cms, mu-plugin, runtime, contenido).
- **Día 2**: Tareas 7–8 (zona Cloudflare, Worker + reglas).
- **Día 3**: Tarea 9 (smoke test). Si pasa, ejecutar Tarea 10 en horario de baja audiencia.
- **Día 4–5**: Tarea 11 (ventana de observación 24 h).
- **Día 5/6**: Tarea 12 (cierre de documentos).

---

## 6. HITL pendientes (resolver antes o durante el corte)

1. **DMARC para M365**: preguntar al cliente la dirección `rua=mailto:`.
   Recomendación: `dmarc-reports@luisdiegoguillen.com`. Se añade en Tarea 7.
2. **Legacy `mail`, `ftp`, `webdisk`**: preguntar al cliente si se usan.
   Por defecto: preservar en Cloudflare.
3. **Screenshot del panel DNS de HostGator**: tomar y guardar fuera del repo.

---

## 7. Comandos de verificación rápida

```powershell
# NS y A del apex
irm "https://dns.google/resolve?name=luisdiegoguillen.com&type=NS" | ConvertFrom-Json | Select-Object -ExpandProperty Answer | Select-Object data
irm "https://dns.google/resolve?name=luisdiegoguillen.com&type=A" | ConvertFrom-Json | Select-Object -ExpandProperty Answer | Select-Object data

# Worker preview
irm https://luis-diego-guillen.javier25arojas.workers.dev/ -Method Head

# CMS
irm https://cms.luisdiegoguillen.com/ -Method Head

# KV
wrangler kv key list --namespace-id 866bf1c2438b44d3a898f1e4771e16d8
```
