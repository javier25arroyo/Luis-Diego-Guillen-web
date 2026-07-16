# Guia Editorial WordPress

## Como publicar

1. Entrar a WordPress Admin.
2. Abrir el tipo de contenido correcto.
3. Crear una nueva entrada.
4. Completar titulo, slug, resumen, contenido y campos ACF.
5. Subir imagen destacada si aplica.
6. Guardar como borrador para revisar.
7. Publicar o programar.

## Que edita cada tipo

- `articulo`: entradas editoriales del sitio.
- `publicacion`: libros, ensayos y colaboraciones.
- `podcast`: episodios de audio.
- `multimedia`: videos y piezas audiovisuales.
- `resena`: menciones o reseñas externas.
- `ajustes-del-sitio` / `configuracion-del-sitio` / `site-settings`: texto global del sitio.

## Reglas de trabajo

- No cambiar slugs de contenido ya publicado.
- Completar siempre los campos requeridos.
- Escribir resúmenes breves y claros.
- Subir imágenes optimizadas antes de publicarlas.
- Revisar la página pública después de publicar.

## Estados

- Borrador: no aparece en el sitio.
- Programado: aparece después de la fecha de publicación.
- Publicado: aparece en el frontend.

## Rol recomendado

El cliente debe usar rol `Editor`. El rol `Administrator` se reserva para mantenimiento técnico.

## Orden recomendado de carga

1. Crear la página de ajustes del sitio.
2. Crear publicaciones.
3. Crear artículos.
4. Crear podcasts y multimedia.
5. Registrar reseñas externas.

## Qué no debe tocar el cliente

- Variables de entorno.
- Slugs técnicos de la integración.
- La configuración del adaptador o del frontend.
- Los archivos MDX del repositorio, salvo que se esté usando el fallback local.
