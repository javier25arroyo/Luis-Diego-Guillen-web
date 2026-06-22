# WordPress Headless Migration Design

## Objetivo

Migrar el sitio actual React/Vite de Luis Diego Guillen a una arquitectura WordPress headless, donde WordPress sea el CMS editorial y el frontend existente siga siendo la experiencia publica.

El cliente debe poder crear, editar, programar y publicar contenido editorial simple desde WordPress sin tocar el repositorio, sin ejecutar comandos y sin depender de un desarrollador para cambios cotidianos.

## Alcance

Incluido:

- Configurar WordPress como CMS headless para contenido editorial.
- Modelar el contenido actual como Custom Post Types y campos ACF.
- Implementar un adaptador `WordPressAdapter` compatible con `ContentRepository`.
- Mantener `MdxAdapter` como fallback temporal durante la migracion.
- Preservar las rutas publicas actuales del frontend.
- Documentar el flujo editorial para el cliente.
- Agregar una estrategia de validacion para comparar contenido MDX contra WordPress.

Fuera de alcance inicial:

- Reemplazar el frontend React/Vite por un theme PHP.
- Crear flujos editoriales avanzados con aprobadores.
- Construir un plugin REST propio desde cero.
- Migrar a WPGraphQL.
- Implementar ecommerce, membresias o paywalls.

## Arquitectura Elegida

La arquitectura sera WordPress headless con REST API nativa, ACF y Custom Post Types.

React/Vite seguira renderizando el sitio publico. WordPress sera la fuente principal de datos cuando `VITE_CMS=wordpress`; si WordPress no esta habilitado, el proyecto podra seguir usando MDX local como fuente de respaldo.

Esta eleccion reduce riesgo porque el proyecto ya tiene una frontera clara de datos en `ContentRepository`. La migracion debe concentrarse en agregar un nuevo adaptador, no en reescribir todas las paginas.

## Modelo de Contenido

WordPress tendra estos tipos de contenido:

- `articulo`: articulos editoriales.
- `publicacion`: libros, ensayos y colaboraciones.
- `podcast`: episodios de podcast.
- `multimedia`: videos, entrevistas u otros recursos audiovisuales.
- `resena`: resenas externas.

Los campos base de WordPress cubren:

- `title`: titulo.
- `slug`: ruta publica.
- `content`: cuerpo principal cuando aplique.
- `excerpt`: resumen.
- `date`: fecha de publicacion.
- `status`: borrador, programado o publicado.
- `featured_media`: imagen destacada.

ACF cubrira los campos especificos actuales:

- Articulos: `category`, `read_time`, `reads`, `tags`.
- Publicaciones: `cat`, `genre`, `year`, `pages`, `publisher`, `awards`, `backcover`, `review`.
- Podcasts y multimedia: `category`, `duration`, `plays`, `excerpt`.
- Resenas: `source`, `date_label`, `about`, `url`.

## Rutas Publicas

El frontend conservara estas rutas:

- `/`
- `/autor`
- `/articulos`
- `/articulos/:slug`
- `/publicaciones`
- `/publicaciones/:slug`
- `/podcasts`
- `/podcasts/:slug`
- `/multimedia`
- `/multimedia/:slug`
- `/resenas`
- `/summa`
- `/contacto`
- `/politica`
- `/suscribase`
- `/mapa`

La migracion debe preservar los slugs existentes para evitar enlaces rotos.

## Integracion Frontend

Se agregara un nuevo adaptador `src/content/adapters/wordpress.ts` que implemente la interfaz existente `ContentRepository`.

El selector de repositorio en `src/content/index.ts` debera soportar:

- `VITE_CMS=wordpress`: usa WordPress.
- `VITE_CMS=sanity`: conserva compatibilidad actual con Sanity.
- cualquier otro valor o variable ausente: usa MDX local.

El adaptador WordPress debera:

- Leer `VITE_WORDPRESS_API_URL`.
- Normalizar respuestas REST al modelo TypeScript actual.
- Usar `_embed` para obtener imagen destacada cuando sea necesario.
- Manejar errores de red devolviendo listas vacias o `null` segun el metodo.
- Evitar que las paginas dependan de la forma cruda de la API de WordPress.

## Administracion Editorial

El cliente usara WordPress Admin para:

- Crear contenido nuevo.
- Editar contenido existente.
- Subir imagenes a la biblioteca de medios.
- Guardar borradores.
- Programar publicaciones.
- Publicar contenido.

No se requiere flujo de revision avanzado. Un rol `Editor` es suficiente para el cliente si no debe administrar plugins, temas o usuarios.

## Migracion de Datos

La migracion inicial copiara el contenido local MDX a WordPress.

Estrategia:

- Inventariar archivos MDX actuales por tipo de contenido.
- Crear los CPTs y grupos ACF antes de importar.
- Importar manteniendo `slug`, `title`, `date`, `excerpt` y campos especificos.
- Validar conteos por tipo: articulos, publicaciones, podcasts, multimedia y resenas.
- Validar manualmente una pagina de lista y una pagina de detalle por tipo.

Si el contenido real del cliente no esta completo en MDX, WordPress se debe cargar manualmente o por CSV controlado antes del corte.

## Seguridad y Operacion

WordPress debe exponerse como CMS, no como frontend principal.

Requisitos:

- Mantener WordPress actualizado.
- Usar HTTPS.
- Limitar usuarios administradores.
- Usar roles editoriales para el cliente.
- Deshabilitar XML-RPC si no se necesita.
- Proteger login con 2FA o rate limiting.
- Permitir CORS solo desde dominios esperados del frontend.
- No guardar credenciales en el repositorio.

## Rendimiento

El frontend debera evitar pedir datos innecesarios.

Medidas:

- Usar endpoints por tipo de contenido.
- Pedir solo campos necesarios cuando sea viable.
- Cachear en CDN o hosting frontend.
- Mantener imagenes optimizadas desde WordPress Media Library.
- Considerar regeneracion o build estatico despues de publicaciones si el hosting lo permite.

## Pruebas y Validacion

Validacion tecnica:

- `pnpm build` debe compilar con `VITE_CMS=wordpress`.
- `WordPressAdapter` debe probar normalizacion de datos con fixtures REST.
- Las rutas principales deben cargar sin romper cuando un endpoint devuelva lista vacia.

Validacion editorial:

- Crear un articulo desde WordPress y verlo en `/articulos`.
- Publicar una publicacion y verla en `/publicaciones/:slug`.
- Crear un podcast y verlo en `/podcasts`.
- Confirmar que borradores no aparecen publicamente.
- Confirmar que contenido programado aparece solo despues de su fecha de publicacion.

## Plan de Corte

Fase 1: Preparacion

- Configurar WordPress, CPTs, ACF y permisos.
- Implementar `WordPressAdapter`.
- Mantener MDX como fallback.

Fase 2: Carga y validacion

- Importar o capturar contenido.
- Comparar listados y detalles contra el sitio actual.
- Corregir slugs y campos incompletos.

Fase 3: Activacion

- Configurar `VITE_CMS=wordpress`.
- Configurar `VITE_WORDPRESS_API_URL`.
- Ejecutar build y smoke test.
- Publicar frontend.

Fase 4: Post-corte

- Monitorear errores.
- Validar publicacion real del cliente.
- Retirar dependencia de MDX solo cuando WordPress tenga paridad completa.

## Riesgos

- Campos ACF mal nombrados pueden romper la normalizacion.
- Slugs cambiados pueden romper enlaces existentes.
- WordPress puede quedar expuesto con permisos excesivos si no se configura bien.
- El frontend actual contiene algunas secciones estaticas en `constants.ts`; hay que decidir si pasan a WordPress o permanecen como configuracion de sitio.
- Si el contenido requiere bloques complejos, el modelo REST simple puede necesitar soporte adicional para Gutenberg.

## Decisiones

- Se usara WordPress headless.
- Se usara REST API nativa con ACF.
- Se mantendra React/Vite como frontend publico.
- Se mantendra MDX como fallback temporal.
- El cliente tendra flujo editorial simple, sin aprobaciones avanzadas.
- No se usara WPGraphQL en la primera fase.
