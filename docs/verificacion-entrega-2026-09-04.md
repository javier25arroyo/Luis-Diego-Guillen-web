# Verificación de entrega — luisdiegoguillen.com

**Fecha de verificación:** 3–4 de septiembre de 2026
**Alcance:** 10 dimensiones ejecutadas contra el despliegue REAL en producción y contra el repositorio.
**Método:** consultas RDAP, DNS, HTTP/TLS en vivo, DOM real en navegador, y lectura del repositorio. Sin acceso autenticado a los paneles de Cloudflare, HostGator, GoDaddy, Microsoft 365 ni al buzón del cliente.

---

## 1. Resumen ejecutivo

**La infraestructura está bien construida. El problema no es técnico: es lo que el sitio dice.**

108 hechos quedaron confirmados con evidencia directa. El DNS está correctamente delegado y con candados anti-secuestro, los certificados son válidos en ambos hosts, TLS 1.3 negocia con cifrado moderno, la caché de borde funciona, el build compila limpio con tests y type-check en verde, los cuatro bindings del Worker existen en producción, y los endpoints de formularios rechazan correctamente todos los caminos de abuso probados (captcha inválido, captcha ausente, CSRF, campos sobredimensionados, método incorrecto). Nada de eso hay que rehacerlo.

Lo que impide entregar hoy es otra cosa:

- **El sitio publica contenido inventado a nombre del autor.** /autor anuncia "120+ artículos publicados" y "40+ episodios de podcast" cuando hay cero de ambos, y un ticker en la cabecera de todas las páginas anuncia cuatro novedades ficticias con fechas concretas, incluido un podcast y una reseña externa que no existen. El propio sitio se desmiente solo: quien lea "120+ artículos" y pulse en Artículos encuentra la sección vacía.
- **Hay errores visibles en cada página.** El pie de página muestra "© 1970" en el 100% de las páginas, junto al aviso de licencia Creative Commons. El primer elemento clicable de la portada lleva a un 404. Tres secciones del menú principal (Podcasts, Multimedia, Reseñas) están completamente en blanco, sin ni siquiera un mensaje: parecen rotas, no vacías.
- **La documentación de entrega no permite operar el sitio.** No dice qué hacer si el sitio se cae ni a quién llamar en ninguno de los cinco proveedores. La guía editorial son 1.6 KB genéricos que ni mencionan la URL de wp-admin — y todo el contenido del sitio depende de que el cliente lo cargue él mismo. El propio documento de entrega existe únicamente en una rama local sin copia en GitHub.
- **Dos verificaciones no se pudieron hacer y son las que más importan.** Nadie ha enviado nunca el formulario de contacto con éxito ni ha confirmado que el correo llegue al buzón. Y un secreto de Turnstile mal configurado produciría exactamente el mismo error que un token inválido legítimo, así que el fallo sería invisible desde fuera y afectaría a todos los usuarios reales.

**12 hallazgos bloquean la entrega. Ninguno es de infraestructura.** Cuatro son contenido y presentación, cuatro son documentación, dos son verificaciones humanas pendientes, uno es seguridad de transporte (un interruptor en Cloudflare) y uno es una cadena de ataque abierta en el CMS.

### Datos operativos a registrar

| Elemento | Fecha | Emisor / Registrador |
|---|---|---|
| Certificado frontend (`www.luisdiegoguillen.com`) | **Caduca 2026-12-02, 19:55:25 GMT** | Google Trust Services (CN=WE1), vía Cloudflare Universal SSL |
| Certificado CMS (`cms.luisdiegoguillen.com`) | **Caduca 2026-11-29, 18:29:46 GMT** | Let's Encrypt (CN=YR1), vía AutoSSL de HostGator |
| Registro del dominio `luisdiegoguillen.com` | **Expira 2027-08-08, 21:30:35 GMT** | GoDaddy.com, LLC (IANA 146) |
| Dominio registrado originalmente | 2016-08-08 | — |
| Nameservers | `marty.ns.cloudflare.com` / `zelda.ns.cloudflare.com` (ambos activos, TTL 6h) | — |

Al momento de la verificación restaban 89 días para el certificado del frontend y 86 para el del CMS. Ninguno caduca en menos de 30 días. **La renovación automática de los tres elementos no es verificable desde fuera** y es el mayor riesgo operativo pendiente.

---

## 2. Lo confirmado, por área

### 2.1 Dominio y DNS — sólido

- Registrador **GoDaddy** (IANA 146), dominio de 10 años de antigüedad, expira 2027-08-08 (coincidente en registry y registrar).
- Nameservers de **Cloudflare** confirmados por tres vías independientes: RDAP, resolver local y Google DNS 8.8.8.8. Ambos en estado `active`.
- **El tráfico se sirve efectivamente por Cloudflare**, no solo el DNS está delegado: `Server: cloudflare` y `CF-RAY` presentes en las respuestas.
- Apex y www resuelven a las mismas IPs anycast, con IPv6 publicado.
- `https://luisdiegoguillen.com/` → **301** → `https://www.luisdiegoguillen.com/` → **200**. Cadena limpia en 2 saltos, sin bucles.
- **Candados anti-secuestro activos** en los 4 estados EPP estándar (delete, renew, transfer y update prohibited).
- Privacidad WHOIS activa (Domains By Proxy): los datos del registrante no quedan expuestos.

### 2.2 Certificados y TLS — sólido

- Ambos certificados **vigentes**, con cadena de confianza verificada hasta raíz pública (GTS Root R4 e ISRG Root X1 respectivamente), `Verify return code: 0 (ok)`.
- El certificado del frontend cubre apex y www mediante SAN comodín; el del CMS cubre `cms.` pese a que su CN es `www.cms.`. **Sin desajuste de nombre en ninguno.**
- Ambos hosts negocian **TLS 1.3** con `TLS_AES_256_GCM_SHA384`; TLS 1.2 también negocia correctamente.
- Las rutas de autenticación del CMS (`wp-login.php`, `wp-admin`) **sí fuerzan HTTPS** con 302: las credenciales del editor no viajan en claro.

### 2.3 Frontend y SEO — sólido salvo Open Graph

- **Las 12 rutas públicas responden 200.** Una ruta inexistente devuelve un **404 real** (no un 200 disfrazado) con página propia y `noindex, nofollow`.
- `robots.txt` y `sitemap-index.xml` responden 200 y apuntan al dominio de producción. El sitemap lista las 12 rutas, **todas en el dominio real, sin URLs de staging ni localhost**.
- Cada ruta tiene `<title>` propio y distinto, canonical autorreferencial correcto, `og:url` único y `robots: index, follow`.
- **Cero fugas de entorno:** 0 ocurrencias de `localhost` y 0 de `workers.dev` en las 12 rutas. **Cero contenido mixto:** ningún `src`/`href` en `http://`.
- Assets y manifest responden 200 con el Content-Type correcto. Fundamentos presentes: `lang="es"`, charset, viewport y JSON-LD (WebSite + Person) con URL de producción.
- La caché de borde funciona: `CF-Cache-Status: HIT` sostenido con `Age` creciente en el HTML, y assets estáticos con `max-age=31536000, immutable`.

### 2.4 CMS WordPress — funcional, con superficie de ataque abierta

- Los **5 CPT** (`articulo`, `publicacion`, `podcast`, `multimedia`, `resena`) responden 200 en la REST API.
- WordPress **7.1**, que es la última versión disponible según api.wordpress.org: no hay retraso de parches en el core.
- La página de login envía `X-Frame-Options`, CSP `frame-ancestors 'self'` y cookies con flags `secure; HttpOnly`.

### 2.5 Formularios y anti-bot — la lógica es correcta

- **El secreto de Turnstile no es la clave de prueba permisiva** de Cloudflare: un token inválido se rechaza con 400 y motivo `turnstile`. (Ojo: esto no prueba que el secreto sea el correcto — ver sección 5.)
- Ningún camino omite el captcha: sin token, con token inválido y con token sobredimensionado, ambos endpoints devuelven 400.
- La **validación de datos corre antes** que Turnstile y devuelve un motivo distinto (`validation`): email mal formado, falta de consentimiento y mensaje de 6000 caracteres (límite 5000) se rechazan correctamente.
- Existe **protección CSRF**: un POST de formulario sin Origin del propio sitio se bloquea con 403 antes de tocar la lógica. Un GET devuelve 404 (solo está exportado POST). Un cuerpo JSON se rechaza con 400 `bad_request` en vez de reventar con 500.
- **En ninguna prueba apareció un 500 crudo, un stack trace ni un 200 falso.**
- El helper de verificación **falla cerrado por diseño**: cualquier error de red, respuesta no-ok o formato inválido se trata como verificación fallida, y no existe ninguna rama que omita la validación.
- El widget está presente en las tres ubicaciones con la misma sitekey real, el script carga, y el cliente traduce cada código de error a un mensaje en español, reiniciando el widget tras un fallo.
- El relay de WordPress **está vivo y protegido**: responde 401 a una llamada sin secreto, es decir la ruta está registrada y el plugin activo.

### 2.6 Repositorio y build — sólido

- **Árbol de trabajo limpio** antes y después del build. `main` sincronizada con `origin/main`.
- **Tests: 8 pasan, 0 fallos.** **Type-check: 0 errores, 0 warnings, 0 hints** sobre 72 archivos. **Build de producción: compila en 13.43s** y genera el sitemap.
- Los **4 bindings existen en producción** según el log del último deploy: `SUBSCRIBERS` (KV), `SESSION` (KV), `IMAGES`, `ASSETS`.
- Todos los secretos y variables que consumen los workflows **existen en GitHub**: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `SITE_URL`, `VITE_CMS`, `VITE_WORDPRESS_API_URL`, `VITE_TURNSTILE_SITEKEY`, `VITE_CF_BEACON_TOKEN`, `VITE_CLARITY_ID`, `WARMUP_BASE_URL`.
- El **fix de BKL-08 funciona**: el sitemap generado con esa rama emite las URLs sin barra final, coherente con el canonical.

### 2.7 Correo — la raíz está bien, el subdominio del relay no

- MX único apuntando a **Microsoft 365**, **un solo** registro SPF terminado en `-all` (hard fail), sin duplicados.
- **DKIM selector1 publicado y válido** (CNAME al tenant de M365, clave RSA presente). `autodiscover` resuelve correctamente.
- Existe una política DMARC publicada (aunque en modo monitor, ver hallazgos).
- El código del formulario usa el remitente del subdominio `cms`, **coherente con el SPF `-all` de la raíz**: no intenta enviar como el dominio principal.

### 2.8 Documentación — la arquitectura está bien descrita

- **No hay contradicción de arquitectura** entre ENTREGA.md, HOSTING.md, DEPLOY_CLOUDFLARE.md y BACKLOG_DESPLIEGUE.md: los cuatro describen lo mismo, y coincide con lo verificado en producción.
- Los documentos distinguen correctamente el buzón de Microsoft 365 del relay de correo saliente del formulario.
- ENTREGA.md **dice la verdad sobre sí misma** en dos puntos importantes: declara que el fix de BKL-08 sigue sin desplegar (cierto), y no contiene ninguna contraseña en texto plano (cierto).
- Nombra correctamente la decisión de titularidad de cuentas como "la última pieza real de la entrega", sin disfrazarla de tarea técnica.

---

## 3. Hallazgos por severidad

### CRÍTICA — bloquean la entrega

**C1. Cifras de trayectoria inventadas en /autor.** El sitio publica "120+ Artículos publicados", "6 Libros y ensayos", "40+ Episodios de podcast" y "15 Años divulgando ciencia". Hay 0 artículos, 0 podcasts y 2 publicaciones visibles. Son datos falsos a nombre del autor, desmentidos por el propio sitio.
→ *Retirar el bloque `STATS` de `src/data/constants.ts` antes de entregar. Si el cliente aporta cifras reales verificadas, reponerlo con esos números.* **BLOQUEA.**

**C2. Ticker de noticias ficticias en todas las páginas.** El ticker "Últimas" de la cabecera (6/6 páginas verificadas) y el bloque "Últimas noticias" de la portada anuncian cuatro novedades con fechas concretas: un ensayo, un episodio de podcast y una reseña externa que no existen en ningún sitio. Contradice el aviso de integridad científica del propio pie de página.
→ *Vaciar el array `NEWS` y ocultar el ticker cuando esté vacío.* **BLOQUEA.**

**C3. La documentación no dice qué hacer si el sitio se cae.** No hay sección de incidentes, ni datos de soporte de ninguno de los cinco proveedores, ni árbol de diagnóstico. Con esta arquitectura, el cliente queda sin ruta de escalado.
→ *Añadir a ENTREGA.md una sección "Si algo falla": tabla de contactos por proveedor, triage mínimo por síntoma, procedimiento de rollback, y a qué persona se llama primero.* **BLOQUEA.**

**C4. La guía editorial no sirve para que el cliente publique solo.** 1.6 KB genéricos que ni nombran el sitio; el paso 1 completo es "Entrar a WordPress Admin." sin URL. Es crítico porque **todo** el contenido del sitio depende de que el cliente lo cargue él mismo.
→ *Reescribirla para este cliente: URL de wp-admin, usuario, recuperación de contraseña, contacto de soporte, tamaños de imagen, vista previa, campos obligatorios por tipo, y el aviso de los 5 minutos de caché. Con capturas.* **BLOQUEA.**

### ALTA

**A1. "© 1970" en el pie de todas las páginas**, junto al aviso de licencia Creative Commons. Artefacto de fecha epoch. → *Corregir el cálculo del año. Es un fallo de una línea visible en el 100% de las páginas.* **BLOQUEA.**

**A2. Enlace 404 en el elemento más visible de la portada.** La tarjeta "EN PORTADA — El espíritu de la ciencia" enlaza a `/articulos/el-espiritu-de-la-ciencia`, que devuelve 404. El slug está cableado en `src/cms/site-content.ts:123`. Además usa el retrato del autor como portada del artículo. → *Hacer defensivo el hero en `src/pages/index.astro`: si el slug no resuelve, renderizar sin enlace. Esto evita que el defecto reaparezca.* **BLOQUEA.**

**A3. Tres secciones del menú completamente en blanco.** /podcasts, /multimedia y /resenas: 0 fichas y ningún mensaje de estado vacío (`gridHeight=0` medido en navegador). No parecen vacías, parecen rotas. → *Añadir el componente `[data-empty]` que ya existe en /articulos. Es la corrección de menor esfuerzo del informe.* **BLOQUEA.**

**A4. El documento de entrega existe solo en el disco local.** 225 líneas en una rama sin upstream, sin copia en GitHub. → *Hacer push de `feature/bkl10-documento-entrega` (mergeando antes BKL-08, por el apilamiento de ramas).* **BLOQUEA.**

**A5. El snapshot de DNS y el procedimiento de rollback no llegan al cliente.** ENTREGA.md apoya cuatro puntos críticos en `GUIA_CORTE_PRODUCCION.md`, excluido por `.gitignore`. Sin él, la entrega no tiene camino de vuelta documentado. → *Mover a ENTREGA.md las partes no secretas: snapshot de registros DNS, nameservers anteriores y procedimiento de rollback con su TTL esperado.* **BLOQUEA.**

**A6. ENTREGA.md dice que las contraseñas están donde ya no están.** Afirma que viven "en el gestor y en GUIA_CORTE_PRODUCCION.md", pero BKL-16 las eliminó de ese archivo. → *Corregir a "únicamente en el gestor de contraseñas acordado", nombrando el gestor concreto.* **BLOQUEA.**

**A7. El camino de éxito de los formularios nunca se ejecutó.** Se probó exhaustivamente el rechazo, pero **un secreto de Turnstile ausente o equivocado produce exactamente el mismo 400 `turnstile` que un token inválido legítimo**. Si estuviera mal configurado, los formularios fallarían para todos los usuarios con este síntoma indistinguible desde fuera. → *Enviar desde un navegador real en las tres ubicaciones y confirmar 200 + llegada del correo + alta en KV.* **BLOQUEA.**

**A8. El sitio se sirve por HTTP plano sin redirigir, y sin HSTS.** `http://www.luisdiegoguillen.com/` devuelve **200 con el HTML real**, incluida `/contacto/`, cuyo formulario con campo de email viaja sin cifrar. El apex por HTTP devuelve un 403 en inglés. El CMS tiene el mismo problema en su portada. → *Activar "Always Use HTTPS" en Cloudflare: un interruptor que corrige los tres síntomas sin tocar código. Después HSTS empezando con max-age=300.* **BLOQUEA.**

**A9. Cadena de ataque abierta en el CMS.** `/wp-json/wp/v2/users` expone la cuenta editorial (`diegoeditor`) sin autenticación, filtrada además por la página de autor y el sitemap de usuarios. Combinado con **xmlrpc.php plenamente operativo** (POST devuelve 200 con `system.multicall`, que permite miles de intentos de contraseña en una sola petición evadiendo los limitadores, y `pingback.ping`), queda una vía completa de fuerza bruta. El 405 del GET a xmlrpc no protege nada. → *Cerrar ambas mitades: filtrar el endpoint REST de usuarios, desactivar el sitemap de usuarios y /author/*; y desactivar XML-RPC por completo, que el frontend no usa. Añadir 2FA.* **BLOQUEA.**

**A10. El subdominio del relay no tiene DKIM.** El correo del formulario sale sin firma criptográfica, con solo un SPF softfail (`v=spf1 a ~all`). Agravante: el PTR de la IP del relay apunta a `consultea.pe`, otro cliente del mismo servidor compartido de HostGator. → *Activar DKIM en cPanel y publicar el TXT en Cloudflare. Es el cambio de mayor impacto para que el correo del formulario no caiga en no deseado.* No bloquea por sí solo, pero está acoplado a A7.

**A11. El fix de SEO de BKL-08 no está desplegado.** Producción emite el sitemap con `/articulos/` y el canonical con `/articulos`; la navegación interna enlaza sin barra. Google descubre las dos variantes por caminos distintos. → *Abrir el PR (la rama está en origin y nunca tuvo PR), mergear y desplegar. Añadir de paso un test unitario, que hoy no tiene ninguno.* No bloquea.

**A12. og:image ausente en las 12 rutas y en los detalles.** Compartir cualquier URL en redes no muestra imagen. ENTREGA.md asigna la tarea entera al cliente, pero la imagen por defecto se declara en `Layout.astro` y no se sube desde WordPress: quedaría huérfana. → *Separar responsabilidades: el cliente aporta la pieza gráfica, el responsable técnico la implementa y sube `twitter:card` a `summary_large_image`.* No bloquea.

**A13. La lista de suscriptores no tiene respaldo.** El KV `SUBSCRIBERS` es dato de negocio del cliente; ENTREGA.md solo documenta backups del CMS. Si se pierde el namespace, se pierde la lista entera. → *Documentar `wrangler kv key list --binding=SUBSCRIBERS --remote` con una cadencia de exportación.* No bloquea.

**A14. La guía de aprovisionamiento del CMS omite el relay de correo.** `docs/guia-wordpress-hostgator.md` no menciona `contact-relay.php` ni `LDG_CONTACT_RELAY_SECRET`. Quien reinstale WordPress siguiéndola dejará el formulario roto sin pista de por qué. → *Añadir el paso completo, incluido el TXT SPF del subdominio y la verificación con un POST al relay.* No bloquea.

**A15. El catálogo editorial está vacío.** 0 de 5 tipos de contenido en el CMS; 5 entradas del menú llevan a páginas sin piezas salvo 2 libros incrustados en el código. Es responsabilidad del cliente tras el traspaso, pero **combinado con C1 produce el peor escenario: un sitio vacío que afirma tener 120 artículos.** → *No bloquea la entrega técnica, pero debe decirse por escrito y con claridad.* No bloquea.

### MEDIA

| # | Hallazgo | Recomendación |
|---|---|---|
| M1 | El entorno de preview `*.workers.dev` sigue público e indexable: 200 en todas las rutas, `Allow: /`, `index, follow` | `workers_dev: false` en wrangler.jsonc, o `noindex` condicionado al Host en el middleware |
| M2 | Sin monitoreo de disponibilidad ni alertas para sitio ni CMS; el criterio del plan sigue sin marcar | Monitor gratuito sobre las 3 comprobaciones (www 200, cms 200, apex 301) + alerta de caducidad SSL |
| M3 | El CMS es indexable y publica "Hello world!" y "Sample Page" en su sitemap | `X-Robots-Tag: noindex` en .htaccess + borrar el contenido de demostración |
| M4 | DMARC en `p=none` **sin `rua`**: ni protege ni da visibilidad | Añadir `rua=`, monitorizar 2-4 semanas, subir a quarantine. **Nunca antes de arreglar el DKIM de cms** |
| M5 | SPF de cms usa solo `a`, autorizando una única IP no confirmada como emisora | Leer `Authentication-Results` de un correo real; ajustar y endurecer a `-all` |
| M6 | Renovación automática del dominio no verificable públicamente (expira 2027-08-08) | Confirmar en GoDaddy + recordatorio de calendario a 60 días |
| M7 | Sin Content-Security-Policy, con terceros integrados (Turnstile, CMS, multimedia) | Empezar en `Report-Only` desde `src/middleware.ts`, promover tras revisar violaciones |
| M8 | Sin `X-Frame-Options` ni `X-Content-Type-Options`: clickjacking posible sobre /contacto/ y /suscribase/ | Cabeceras estáticas en el middleware o Transform Rules |
| M9 | El borde reescribe `max-age=0` del código a `max-age=14400`: el cliente puede no ver su contenido nuevo hasta 4h | "Browser Cache TTL" → "Respect Existing Headers" |
| M10 | Estado vacío de /articulos mal redactado ("no coincide con este filtro" con el filtro en "Todos") | Distinguir "sin contenido" de "sin resultados del filtro" |
| M11 | 4 de 5 categorías de /publicaciones quedan en blanco al seleccionarlas, sin mensaje | Añadir estado vacío; no ofrecer categorías sin obras |
| M12 | 6 publicaciones ficticias (p1-p6) siguen en el repo con premios y reseñas inventados; un cambio de `VITE_CMS` las publicaría | Borrarlas o vaciar sus campos inventados |
| M13 | `og:title` duplicado entre / y /autor | Dar a /autor un og:title propio |
| M14 | El warmup declara cron de 5 min pero corre cada 1h45–5h, y **siempre reporta verde aunque falle** | Añadir `exit 1` si el código no es 2xx/3xx; mover a cron externo o documentar el intervalo real |
| M15 | DEPLOY_CLOUDFLARE.md: estado congelado en agosto, checklist pidiendo el binding `EMAIL` ya eliminado, y secciones en futuro sobre un corte ya ejecutado | Sustituir el estado por una instrucción viva; actualizar el checklist al relay; reescribir en pasado |
| M16 | ENTREGA.md declara los formularios "verificado" cuando falta la confirmación del buzón | Matizar y mover a pendientes |
| M17 | `.gitignore` ignora `*.md` y `/docs/`: `docs/concepto-sitio-web-mandamientos.md` (lectura obligatoria según CLAUDE.md) y PRODUCT.md **no están versionados** | Sustituir por exclusiones nominales y versionar ambos |
| M18 | El BACKLOG prohíbe cortar a producción antes de cerrar BKL-11/12; se cortó igual y la documentación no reconoce la desviación | Añadir nota de excepción con riesgo aceptado, firmada |

### BAJA

DNSSEC deshabilitado (activar en el orden Cloudflare → GoDaddy, nunca al revés). Meta `generator` y `readme.html` expuestos en el CMS. Faltan `Referrer-Policy` y `Permissions-Policy`, y HSTS en el CMS. Sin rate limiting en `/api/*` (riesgo acotado: no se envía correo sin token válido). CNAME de DKIM selector2 colgante (estado habitual de M365). Subdominio cms sin MX: los rebotes se pierden. `og:type` genérico en detalles y fichas de publicación ausentes del sitemap. Biografía de /autor con markdown sin procesar (`_cursiva_` literal). Fichas de las dos novelas incompletas (sin año, páginas ni contraportada). Inconsistencias de documentación: "8 tipos" cuando son 5+1, Node 20 vs 22.x, referencias a `SPIKE_GITHUB_PAGES.md` inexistente, contradicción sobre el proxy de Vite (restos de la etapa React). `release.yml` omite `VITE_CLARITY_ID`. Correos personales publicados en ENTREGA.md.

### INFORMATIVA

`main` no coincide con el SHA desplegado, pero el delta es exclusivamente documental (3 líneas). El enrutado del dominio hacia el Worker no está versionado: vive solo en el panel. El despliegue automático está desactivado con un comentario que justifica el bloqueo por tickets ya cerrados. `robots.txt` de producción lleva un bloque inyectado por Cloudflare que bloquea crawlers de IA (decisión de negocio, no técnica) y un TXT `MS=` residual en el DNS. La delegación de nameservers cambió el mismo día de la verificación (coherente con el corte). La publicación programada de WordPress nunca se probó pero la guía la ofrece al cliente.

---

## 4. Lo que solo puede confirmar una persona

Ordenado por prioridad. Los diez primeros bloquean la entrega.

1. **Decidir la titularidad de las cuentas.** O el desarrollador sigue administrando Cloudflare, GitHub y Turnstile como servicio continuo, o todo se transfiere al cliente. Hoy la zona y el Worker viven bajo una cuenta personal del desarrollador.
2. **Enviar los formularios desde un navegador real** en las tres ubicaciones y confirmar 200 con mensaje de éxito. Única prueba que descarta un secreto de Turnstile mal configurado.
3. **Confirmar en el buzón de Microsoft 365** que llega el correo del formulario, revisando Correo no deseado y cuarentena.
4. **Autorizar la retirada de las cifras y noticias inventadas**, o aportar los datos reales.
5. **Confirmar en GoDaddy que la renovación automática está encendida** y que el medio de pago no vence antes del 2027-08-08.
6. **Autorizar el push** de la rama con el documento de entrega (hoy sin copia fuera de este disco).
7. **Autorizar el merge y despliegue** del fix de BKL-08.
8. **Aportar los contactos de soporte y escalado** de los cinco proveedores.
9. **Completar los 3 campos "(confirmar)"** del inventario: titular de HostGator, cuenta y titular de GoDaddy.
10. **Decidir cómo se entrega el contenido de `GUIA_CORTE_PRODUCCION.md`** (snapshot de DNS y rollback), hoy excluido de git.
11. Activar **"Always Use HTTPS"** y HSTS en Cloudflare.
12. Confirmar en wp-admin si `diegoeditor` es la única cuenta, su rol real, y activar **2FA**.
13. Confirmar con HostGator si se puede activar **DKIM para el subdominio** y cuál es su IP saliente real.
14. Leer las cabeceras `Authentication-Results` de un correo real del formulario.
15. **Contratar el monitor de uptime** con alerta de caducidad SSL.
16. Verificar en Cloudflare que **`TURNSTILE_SECRET` y `CONTACT_RELAY_SECRET` están cargados** y que el primero corresponde a la sitekey publicada.
17. Verificar el valor de **`WARMUP_BASE_URL`** en GitHub: si sigue en `*.workers.dev`, el warmup calienta el host equivocado.
18. **Acordar el contrato de mantenimiento** (ENTREGA.md deja el responsable en blanco).
19. Confirmar el **modo SSL/TLS de la zona** (Flexible dejaría sin cifrar el tramo hasta el origen) y la versión mínima de TLS.
20. Poner "Browser Cache TTL" en "Respect Existing Headers".
21. Comprobar en cPanel: backup semanal activo y restaurable, AutoSSL habilitado, WAF/ModSecurity.
22. Confirmar si el plugin anti-fuerza-bruta está realmente activo y con qué umbral, y si el core tiene automáticas.
23. Revisar si hay borradores o entradas programadas en WordPress (la API pública solo muestra lo publicado).
24. Confirmar que las dos novelas y la editorial "Uruk Editores" son correctas, y aportar año, páginas y contraportada.
25. Aprobar la pieza gráfica de og:image (1200x630) y el copy de los estados vacíos.
26. Dar de alta el sitio en Search Console y comprobar si el CMS o el preview ya están indexados.
27. Decidir sobre el preview, la indexabilidad del CMS y el bloqueo de crawlers de IA.
28. Crear el buzón para reportes DMARC; decidir DNSSEC, la URL heredada y la rotación de contraseñas.
29. Confirmar que el cambio de nameservers del 2026-09-03 lo hizo el equipo.
30. Verificar que Microsoft Clarity recibe datos y que M365 tiene la firma DKIM habilitada.

---

## 5. Lo que quedó sin verificar

### Afirmaciones degradadas por evidencia insuficiente

Tres elementos marcados como "confirmados" no lo están y se han movido aquí:

- **"El SPF del relay es técnicamente funcional"** — es una inferencia desde el registro A del subdominio, que no demuestra que HostGator envíe desde esa IP. La propia dimensión se contradice en sus hallazgos.
- **"Hay un plugin de limitación de intentos de login activo"** — basado en una cookie. Una cookie sugiere, no demuestra, ni dice con qué umbral.
- **"El código desplegado corresponde al código actual de main"** — el `git diff` es sólido, pero la conclusión asume que el artefacto en producción provino de ese SHA, algo que no se verificó contra la API de Cloudflare.

### Huecos con acceso bloqueado

El **MCP de Cloudflare falló al conectar** (CONNECT_TIMEOUT tras 30 s) y el de GitHub devolvió un error de autorización. Todo lo dicho sobre el borde está **inferido de respuestas HTTP observadas, no leído de la configuración**: Always Use HTTPS, HSTS, Minimum TLS Version, Browser Cache TTL, modo SSL/TLS, Universal SSL, Transform Rules, whitelist de Turnstile, Cache Rules y la pertenencia de los KV a la cuenta correcta. Tampoco se pudo confirmar la existencia real de los secretos del Worker ni qué versión está activa ahora mismo.

Sin credenciales del CMS quedó sin ver el estado autenticado de wp-admin: plugins instalados, roles reales, ajustes de Lectura, si los endpoints REST de escritura exigen autenticación, y la versión de PHP.

`dig` y `host` no están instalados (solo `nslookup` de Windows, que además no soporta consultas DS), así que no hubo consultas autoritativas directas ni verificación DNSSEC por DNS — el estado quedó confirmado por RDAP. La propagación solo se midió desde dos resolvers, ambos respondiendo desde caché.

### Lo que nadie miró y debería mirarse antes de entregar

Estos huecos no son limitaciones de acceso: simplemente no entraron en el alcance de ninguna dimensión.

- **Rendimiento y Core Web Vitals.** No se ejecutó ninguna medición. Un cliente lo nota inmediatamente.
- **Accesibilidad.** Ninguna auditoría de contraste, foco, teclado o lectores de pantalla — pese a que el repositorio incluye un script `audit:contrast` que no se corrió.
- **Móvil y modo oscuro.** No se emuló viewport móvil ni `prefers-color-scheme`. No se puede afirmar nada sobre cómo se ven los listados vacíos en pantallas pequeñas, que es donde estará la mayoría del tráfico.
- **Los textos legales contra el documento de mandamientos.** `docs/concepto-sitio-web-mandamientos.md` es la fuente de verdad declarada del proyecto (CLAUDE.md la marca como lectura obligatoria) y fija verbatim la política de privacidad, la política de participación y las 8 categorías de Summa Scientiae. **Nadie contrastó lo publicado contra ese documento**, que además no está versionado en git. El contenido de /politica, /mapa, /contacto y /suscribase se verificó que responde 200 pero no se auditó.
- **La integración de campos ACF.** Los 5 CPT responden 200 pero devuelven cero elementos, así que nadie ha comprobado que los campos que el frontend espera coincidan con los que WordPress publica. **El primer contenido real que cargue el cliente es la primera prueba de esa integración.**
- **Captura visual real.** La herramienta de screenshot falló por timeout; toda la verificación de lo que ve el visitante se hizo por DOM y HTML servido, nunca por inspección visual de la página renderizada.

### Otros huecos menores

Deduplicación de suscriptores en KV y comportamiento ante fallo del relay (no provocables sin token válido). Comportamiento POST de los endpoints en el preview (no se probó deliberadamente: enviaría correo real). Si `pnpm install --frozen-lockfile` resuelve limpio (se usó el `node_modules` existente). Los códigos HTTP reales del warmup (dado que siempre reporta verde, podría llevar tiempo fallando en silencio). Validación del JSON-LD con Rich Results Test. OCSP stapling y estado de revocación. Si el servidor acepta TLS 1.0/1.1 (la primera medición fue un falso positivo del cliente OpenSSL local). El certificado del tramo Cloudflare → origen, no observable desde fuera. Y el resto de documentos del repositorio que probablemente arrastran restos de la etapa React+Vite.

---

## 6. Conclusión

Lo difícil ya está hecho y está bien hecho: DNS, TLS, build, despliegue, protección anti-bot y la lógica de los endpoints. Lo que falta para entregar sin errores es de otra naturaleza — retirar lo que el sitio afirma y no es cierto, corregir cuatro defectos visibles en cada página, escribir la documentación operativa que hoy no existe, y ejecutar las dos verificaciones humanas que ninguna herramienta puede hacer: enviar el formulario y mirar el buzón.
