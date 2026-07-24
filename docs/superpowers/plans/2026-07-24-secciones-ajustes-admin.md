# Secciones visuales en "Ajustes del sitio" — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Insertar 9 encabezados visuales (`type => 'heading'`, campo nativo de Meta Box) en el array `fields` de la meta box `site_settings` de `wordpress-config/mu-plugins/site-content.php`, sin mover, renombrar ni quitar ningún campo existente, para que la página `ajustes-del-sitio` deje de ser una lista plana de ~60 campos.

**Architecture:** Cambio de un solo archivo PHP (mu-plugin). Los encabezados son campos puramente visuales sin `id`, por lo que no afectan `rwmb_meta()` ni el bridge REST (`register_rest_field('page', 'acf', ...)`) que arma la respuesta que consume el frontend. Verificación manual contra el stack Docker local: diff de la respuesta REST antes/después (debe ser idéntica) y revisión del log de PHP del contenedor.

**Tech Stack:** PHP (mu-plugin de WordPress), Meta Box (plugin ya instalado, campo nativo `heading`), Docker Compose (`docker-compose.wordpress.yml`) para verificación local.

## Global Constraints

- No se cambia ningún `id` de campo existente (fuente: spec, "Qué NO cambia").
- No se cambia el orden relativo de los campos existentes entre sí.
- No se toca el bridge REST (`register_rest_field`) ni los grupos ACF de los CPT.
- Los encabezados usan exactamente esta sintaxis: `['type' => 'heading', 'name' => 'Texto del encabezado']` (sin `id`).
- Fuente de verdad de textos y posiciones: spec `docs/superpowers/specs/2026-07-24-secciones-ajustes-admin-design.md`, sección "Secciones y encabezados" (9 encabezados exactos, en este orden: Identidad del sitio, Navegación, Portada (Hero), Secciones de listado, Newsletter, Autor, Summa, Pie de página, Contacto).

---

### Task 1: Insertar los 9 encabezados en site-content.php

**Files:**
- Modify: `wordpress-config/mu-plugins/site-content.php:158-259` (el array `fields` dentro de `$meta_boxes[] = [...]`, filtro `rwmb_meta_boxes`)

**Interfaces:**
- Consumes: ninguno (no depende de otras tareas).
- Produces: el mismo array `fields`, con 9 elementos nuevos de tipo `heading` intercalados. Ningún consumidor externo (el bridge REST, líneas 269-358 del mismo archivo) cambia, porque itera por `id` explícito, no por posición ni por conteo de campos.

- [ ] **Step 1: Localizar los 9 puntos de inserción**

Abrir `wordpress-config/mu-plugins/site-content.php` y confirmar, dentro del array `fields` de `site_settings` (arranca en la línea 158 con `['id' => 'site_name', ...]`), el primer campo de cada uno de estos 9 grupos:

| # | Encabezado | Se inserta antes de (campo `id`) |
|---|---|---|
| 1 | Identidad del sitio | `site_name` (primer campo del array, línea 159) |
| 2 | Navegación | `nav_items` (línea 165) |
| 3 | Portada (Hero) | `home_hero_eyebrow` (línea 171) |
| 4 | Secciones de listado | `home_articles_eyebrow` (línea 191) |
| 5 | Newsletter | `home_newsletter_eyebrow` (línea 198) |
| 6 | Autor | `author_eyebrow` (línea 201) |
| 7 | Summa | `summa_eyebrow` (línea 216) |
| 8 | Pie de página | `footer_eyebrow` (línea 228) |
| 9 | Contacto | `contact_eyebrow` (línea 255) |

Los números de línea son los del archivo antes de este cambio; al insertar el encabezado 1, todas las líneas siguientes se corren +1, así que localizar cada punto por el `id` del campo (búsqueda de texto), no por número de línea fijo.

- [ ] **Step 2: Insertar cada encabezado**

Para cada fila de la tabla, agregar inmediatamente antes del campo indicado una línea:

```php
['type' => 'heading', 'name' => 'Identidad del sitio'],
```

(sustituyendo `'name'` por el texto de esa fila). El resultado para el inicio del array queda así, por ejemplo para los dos primeros grupos:

```php
'fields' => [
    ['type' => 'heading', 'name' => 'Identidad del sitio'],
    ['id' => 'site_name', 'name' => 'Nombre del sitio', 'type' => 'text', 'required' => true],
    ['id' => 'roles', 'name' => 'Línea del autor', 'type' => 'text'],
    ['id' => 'tagline', 'name' => 'Lema', 'type' => 'text'],
    ['id' => 'email', 'name' => 'Correo de contacto', 'type' => 'email', 'required' => true],
    ['id' => 'license', 'name' => 'Licencia', 'type' => 'text'],
    ['type' => 'heading', 'name' => 'Navegación'],
    [
        'id' => 'nav_items', 'name' => 'Navegación principal', 'type' => 'group', 'clone' => true, 'sort_clone' => true,
        'fields' => [
            ['id' => 'label', 'name' => 'Etiqueta', 'type' => 'text'],
            ['id' => 'to', 'name' => 'Ruta', 'type' => 'text'],
        ],
    ],
    ['type' => 'heading', 'name' => 'Portada (Hero)'],
    ['id' => 'home_hero_eyebrow', 'name' => 'Hero: eyebrow', 'type' => 'text'],
    // ... resto de home_hero_*, home_featured_*, home_image_label, home_news, home_stats sin cambios ...
```

Repetir el mismo patrón para los 7 encabezados restantes, en los puntos de la tabla del Step 1. No mover ningún campo existente — solo insertar la línea del `heading` inmediatamente antes del primer campo de cada grupo.

- [ ] **Step 3: Verificar que no se rompió la sintaxis PHP**

No hay PHP CLI en este entorno de desarrollo (verificado: `php -v` no existe fuera de los contenedores). Usar el propio contenedor de WordPress para el lint:

```powershell
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml up -d
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml exec wordpress php -l /var/www/html/wp-content/mu-plugins/site-content.php
```

Expected: `No syntax errors detected in /var/www/html/wp-content/mu-plugins/site-content.php`

Si el path dentro del contenedor difiere (confirmar con `docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml exec wordpress ls /var/www/html/wp-content/mu-plugins/`), ajustar el comando al path real listado.

- [ ] **Step 4: Capturar la respuesta REST ANTES de este cambio como referencia**

Este paso en realidad debe correrse contra el código previo al Step 2 (antes de editar), por eso si ya se editó el archivo, usar git para comparar contra el commit anterior en su lugar:

```powershell
git stash
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml restart wordpress
Start-Sleep -Seconds 3
Invoke-RestMethod "http://localhost:18100/wp-json/wp/v2/pages?slug=ajustes-del-sitio" | ConvertTo-Json -Depth 10 | Set-Content antes.json
git stash pop
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml restart wordpress
Start-Sleep -Seconds 3
Invoke-RestMethod "http://localhost:18100/wp-json/wp/v2/pages?slug=ajustes-del-sitio" | ConvertTo-Json -Depth 10 | Set-Content despues.json
Compare-Object (Get-Content antes.json) (Get-Content despues.json)
```

Expected: `Compare-Object` no imprime diferencias (o solo diferencias irrelevantes de formato de `ConvertTo-Json` si las hubiera, ninguna en el contenido `acf.*`). Si no hay contenido todavía en la página `ajustes-del-sitio` en este WordPress local, el `pages?slug=` puede devolver un array vacío `[]` en ambos archivos — en ese caso confirmar que ambos archivos son `[]` (igualmente prueba que el cambio no rompió el endpoint), y anotar en el reporte que no había datos de fondo para comparar campo por campo.

Borrar `antes.json` y `despues.json` al terminar (no versionar).

- [ ] **Step 5: Revisar el log de PHP del contenedor**

```powershell
docker compose --env-file .env.wordpress -f docker-compose.wordpress.yml logs wordpress --tail 50
```

Expected: sin nuevos `PHP Warning`, `PHP Notice` ni `PHP Fatal error` relacionados a `site-content.php`.

- [ ] **Step 6: Confirmación visual (si hay acceso de navegador)**

Si el entorno de ejecución tiene navegador disponible: abrir `http://localhost:18100/wp-admin`, entrar a la página con slug `ajustes-del-sitio`, y confirmar visualmente que aparecen los 9 encabezados en negrita, en el orden de la tabla del Step 1, dividiendo la lista de campos en bloques. Si no hay navegador disponible en este entorno, omitir este paso y confiar en los Steps 3-5 (sintaxis + REST + logs) como verificación, indicándolo así en el reporte.

- [ ] **Step 7: Commit**

```bash
git add wordpress-config/mu-plugins/site-content.php
git commit -m "feat(wordpress): agregar encabezados visuales a ajustes del sitio"
```

---

## Fuera de alcance de este plan

- Ocultar menús de WordPress sin usar, columnas rápidas en listados de CPT, agrupar CPT bajo un menú "Contenido" (explícitamente descartados en el spec para esta iteración).
- Cualquier cambio a campos ACF de los CPT o al bridge REST.
