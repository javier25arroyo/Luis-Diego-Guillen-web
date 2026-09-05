# Plan de posicionamiento SEO — luisdiegoguillen.com

Documento maestro para el objetivo: que "Luis Diego Guillén" y "Luis Diego
Guillén Martínez" posicionen bien en buscadores. Coordina el trabajo de
`BKL-18` (Search Console e índice heredado) y añade todo lo demás que afecta
el posicionamiento y que hasta hoy (2026-09-04) no estaba cubierto.

## 0. Antes de leer el plan: qué puede y qué no puede lograr

**Ningún ajuste técnico garantiza el primer lugar.** Lo que sigue maximiza las
probabilidades y elimina lo que hoy juega en contra, pero el resultado final
depende también de factores que este documento no controla: cuánto tiempo
lleva el sitio indexado, cuánta autoridad externa (enlaces desde otros sitios
reales) tiene el dominio, y si existe otra persona con un nombre parecido
compitiendo por la misma búsqueda.

De todo lo que sigue, **dos cosas pesan más que el resto combinado**:

1. **Contenido real** (`BKL-11`/`BKL-12`) — un sitio con 0 artículos, 0
   podcasts y 2 publicaciones no le da a Google casi nada que indexar ni
   mostrar. Ninguna limpieza de índice ni cabecera de seguridad compensa un
   catálogo vacío.
2. **Autoridad externa** (Fase 5) — que el nombre completo aparezca en
   páginas de terceros reales y confiables (editoriales, prensa, perfiles
   profesionales) es la señal más fuerte que existe para que Google asocie
   ese nombre con este sitio. Es lento y no es un fix de código.

Todo lo demás (limpieza de índice heredado, cabeceras, metadatos, HTTPS,
etc.) es higiene técnica necesaria pero de impacto más chico.

## 1. Estado actual (resumen)

Verificado en el informe [`verificacion-entrega-2026-09-04.md`](verificacion-entrega-2026-09-04.md)
y en el trabajo posterior de `BKL-18`:

- Search Console: propiedad de dominio verificada, sitemap enviado.
- Índice heredado del WordPress Elementor anterior: **20 de 27** prefijos
  identificados ya en solicitud de retirada (los 5 directorios de spam
  completos, los 5 prefijos base de WordPress, los 10 años 2016-2025
  completos).
- Indexación forzada (cola prioritaria) para `/` y `/autor`.
- JSON-LD `Person` con `alternateName` = nombre legal completo.
- Cuatro defectos visibles corregidos: año del footer, contenido inventado
  retirado, enlace roto del hero, listados vacíos sin mensaje.
- Cabeceras de seguridad estáticas (`X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) agregadas y
  verificadas en runtime real.

## 2. Fases

### Fase 1 — Completar ahora (bajo mi control, sin pedir nada nuevo)

- [ ] Enviar los 7 prefijos de retirada restantes: `/luisdiegog/`,
  `/obra-literaria`, `/obra_literaria/`, `/Obras`, `/html-sitemap`, `/books`,
  `/libro`.
- [ ] Revisar el informe **"Páginas"** de Search Console una vez pasen
  24-48h desde la verificación de la propiedad (2026-09-04) — confirmar
  cuántas rutas del sitio nuevo están indexadas y si hay errores de rastreo.
- [ ] Revisar el informe **"Enlaces"** de Search Console una vez tenga datos
  — evaluar si hay backlinks tóxicos apuntando a las URLs de spam que
  ameriten un disavow.
- [ ] Repetir `site:luisdiegoguillen.com` en Google cada 1-2 semanas para
  confirmar que el índice heredado va desapareciendo.

### Fase 2 — Requiere tu autorización explícita (cambios de configuración de cuenta)

Estas acciones **no las voy a ejecutar sin que digas que sí** — son cambios de
configuración en cuentas de terceros (Cloudflare, HostGator), no cambios de
código:

- [ ] **Activar "Always Use HTTPS"** en Cloudflare (SSL/TLS → Edge
  Certificates). Hoy el sitio también responde por HTTP sin cifrar, incluido
  `/contacto`, que recoge datos personales. Un interruptor.
- [ ] **Cambiar "Browser Cache TTL"** a "Respect Existing Headers" en
  Cloudflare (Caching → Configuration) — hoy sobrescribe el `max-age=0` del
  código por 4 horas, así que un visitante recurrente puede tardar en ver
  contenido recién publicado.
- [ ] **Cerrar la enumeración de usuarios y XML-RPC** en el CMS
  (`cms.luisdiegoguillen.com`) — `/wp-json/wp/v2/users` expone la cuenta
  `diegoeditor` sin autenticación, y `xmlrpc.php` sigue respondiendo,
  combinados abren una vía de fuerza bruta contra el login. Requiere acceso a
  `wp-admin` o al `.htaccess` de HostGator.
- [ ] **Activar DKIM** para `cms.luisdiegoguillen.com` en cPanel de
  HostGator (Email → Email Deliverability) — mejora la entregabilidad del
  correo del formulario de contacto (hoy solo tiene SPF con softfail).
- [ ] **Activar DNSSEC** — requiere acceso simultáneo a Cloudflare y GoDaddy,
  en ese orden estricto (generar el DS en Cloudflare primero, publicarlo en
  GoDaddy después). Endurecimiento recomendable, no bloqueante.
- [ ] **Actualizar DMARC** para incluir una etiqueta `rua=` (buzón de
  reportes) — hoy está en `p=none` sin visibilidad.
- [ ] **Contratar un monitor de uptime** (UptimeRobot, BetterStack o
  Cloudflare Health Checks) sobre `/` (200), `cms.` (200) y el apex (301) —
  decidir con qué cuenta y si querés que yo lo configure o lo hacés vos.
- [ ] **Decidir sobre el entorno de preview** `*.workers.dev` — sigue
  público e indexable, contenido duplicado del sitio real. Opciones:
  desactivarlo (`workers_dev: false` en `wrangler.jsonc`) o restringirlo con
  Cloudflare Access.
- [ ] **Decidir sobre la indexabilidad del CMS** — `cms.luisdiegoguillen.com`
  es rastreable y todavía sirve el "Hello world!" y la "Sample Page" por
  defecto de WordPress. Recomendado: activar "Disuade a los motores de
  búsqueda" en Ajustes → Lectura, y borrar ese contenido de muestra.

### Fase 3 — Código, sin bloqueos de terceros

- [x] Cabeceras de seguridad estáticas — hecho hoy (`src/middleware.ts`).
- [ ] **`og:image` por defecto** — el código para wirearlo ya existe
  (`Layout.astro`), solo falta el archivo gráfico (1200×630). En cuanto el
  cliente lo aporte, lo integro el mismo día.
- [ ] **`twitter:card`** a `summary_large_image` una vez exista la
  `og:image` (hoy en `summary`, sin imagen no tiene sentido el formato
  grande).
- [ ] **`og:type`** correcto por tipo de contenido en páginas de detalle
  (`article`/`book` en vez de `website`) — trivial, pero solo tiene efecto
  observable cuando haya contenido real que enlazar.
- [ ] **`sameAs`** en el `Person` schema, apuntando a perfiles verificados
  reales del autor (LinkedIn, editoriales de sus libros, etc.) — necesito
  que me pases las URLs; es el enlace más directo entre este sitio y el
  "grafo de conocimiento" de Google para ese nombre.
- [ ] **Sitemap con rutas de detalle** — hoy solo lista páginas estáticas
  (limitación de `@astrojs/sitemap`, no puede enumerar rutas SSR). Si se
  quiere, hace falta un generador de sitemap a medida; bajo impacto mientras
  el catálogo esté vacío, más relevante una vez haya contenido real.
- [ ] **CSP** (`Content-Security-Policy`) — deliberadamente fuera de esta
  ronda. Antes de escribirla hay que inventariar todos los orígenes de
  terceros que carga el sitio (Turnstile, medios embebidos) y desplegarla
  primero en modo `Report-Only` para no romper nada. Lo hago en cuanto se dé
  luz verde a esa investigación.

### Fase 4 — Depende del cliente (el hueco más grande)

- [ ] **`BKL-11` — contenido real**: artículos, publicaciones, podcasts,
  multimedia, reseñas. Hoy: 0, 0, 0, 0, 2. Sin esto, el resto del plan tiene
  un techo bajo.
- [ ] **`BKL-12` — imágenes reales**: portadas y miniaturas de cada pieza,
  más la gráfica de marca para `og:image`.
- [ ] **Decisión sobre el PDF legado de 2017** indexado (hallazgo de
  `BKL-08`): ¿se redirige con 301 a un destino equivalente, o se deja caer
  del índice?

### Fase 5 — Autoridad externa (fuera de código, semanas/meses)

Esto es lo que de verdad decide si el sitio compite por el primer lugar a
mediano plazo. Es desarrollo de marca/negocio, no una tarea técnica:

- [ ] Perfiles profesionales verificados y enlazados desde el sitio (y
  viceversa): LinkedIn, página de autor en las editoriales de sus libros,
  Google Scholar/ORCID si aplica por su perfil de científico cognitivo.
- [ ] Prensa/entrevistas ya existentes o futuras que mencionen el nombre
  completo con enlace al sitio.
- [ ] Evaluar si aplica un perfil de Google Business (si el cliente ofrece
  servicios reservables, charlas, consultas).
- [ ] Mantener el nombre completo consistente entre el sitio y esas fuentes
  externas — inconsistencias de nombre diluyen la señal.

### Fase 6 — Monitoreo continuo (cadencia sugerida)

- **Semanal (primeras 4 semanas):** revisar Search Console → Rendimiento y
  Cobertura, confirmar que las páginas nuevas se van indexando.
- **Cada 2 semanas:** `site:luisdiegoguillen.com` en Google, confirmar caída
  del índice heredado.
- **Mensual:** buscar "Luis Diego Guillén Martínez" y "Luis Diego Guillén"
  directamente en Google para medir posición real.
- **Cuando haya datos:** revisar el informe "Enlaces" para decidir sobre un
  disavow.

## 3. Matriz de responsables

| Acción | Quién | Bloqueador |
|---|---|---|
| Prefijos de retirada restantes | Yo | Ninguno |
| Revisión de informes de Search Console | Yo | Tiempo (24-48h / acumulación de datos) |
| Cabeceras de seguridad | Yo | Ninguno — ya hecho |
| `og:image`, `og:type`, `sameAs` (código) | Yo | Insumos del cliente (imagen, URLs de perfiles) |
| CSP | Yo | Inventario de orígenes, luego luz verde |
| Always Use HTTPS, Browser Cache TTL, DNSSEC | Vos (o yo con tu ok) | Tu autorización — cuenta de Cloudflare |
| DKIM, XML-RPC/enumeración de usuarios | Vos (o yo con tu ok) | Tu autorización — cuenta de HostGator |
| Monitor de uptime | Vos | Decisión de proveedor/cuenta |
| Contenido e imágenes reales | Cliente | — |
| Autoridad externa (Fase 5) | Cliente / vos | — |

## 4. Referencias

- Auditoría completa con evidencia: [`verificacion-entrega-2026-09-04.md`](verificacion-entrega-2026-09-04.md)
- Backlog operativo: [`BACKLOG_DESPLIEGUE.md`](../BACKLOG_DESPLIEGUE.md) (`BKL-08`, `BKL-11`, `BKL-12`, `BKL-18`)
- Documento de entrega: [`ENTREGA.md`](../ENTREGA.md)
