# WordPress Content Model

## Objetivo

WordPress funciona como CMS headless. El cliente administra contenido en WordPress Admin y el frontend React/Vite consume la REST API.

## Plugins requeridos

- Advanced Custom Fields.
- Custom Post Type UI, o registro equivalente de CPTs por codigo si el hosting lo permite.
- Plugin de seguridad con 2FA o rate limiting para login.

## Custom Post Types

| CPT | REST base | Uso |
| --- | --- | --- |
| Articulo | `articulo` | Articulos editoriales |
| Publicacion | `publicacion` | Libros, ensayos y colaboraciones |
| Podcast | `podcast` | Episodios de podcast |
| Multimedia | `multimedia` | Videos, entrevistas y recursos audiovisuales |
| Resena | `resena` | Resenas externas |

Cada CPT debe tener `show_in_rest=true`.

## Campos ACF

### Articulo

| Field name | Type | Required |
| --- | --- | --- |
| `category` | Text | Yes |
| `read_time` | Text | Yes |
| `reads` | Number | No |
| `tags` | Text or repeater | No |

### Publicacion

| Field name | Type | Required |
| --- | --- | --- |
| `cat` | Select | Yes |
| `genre` | Text | Yes |
| `year` | Text | Yes |
| `pages` | Number | Yes |
| `publisher` | Text | Yes |
| `awards` | Text | No |
| `backcover` | Textarea | Yes |
| `review` | Textarea | No |

Allowed `cat` values:

- `novelas`
- `divulgacion`
- `relatos`
- `ensayos`
- `colaboraciones`

### Podcast y multimedia

| Field name | Type | Required |
| --- | --- | --- |
| `category` | Text | Yes |
| `duration` | Text | Yes |
| `plays` | Number | No |
| `excerpt` | Textarea | Yes |

### Resena

| Field name | Type | Required |
| --- | --- | --- |
| `source` | Text | Yes |
| `date_label` | Text | Yes |
| `about` | Text | Yes |
| `url` | URL | Yes |

## REST y CORS

- Cada CPT debe exponer su REST base exacto.
- El endpoint publico esperado es `/wp-json/wp/v2`.
- CORS debe permitir solo el dominio del frontend, no `*`.
- Si el frontend usa credenciales en el futuro, `Access-Control-Allow-Origin` debe ser un origen explicito.

## Slugs

Los slugs deben conservar los valores actuales del frontend. Cambiar un slug rompe enlaces publicos.
