# Recursos y bibliotecas

## Publicar contenido

1. Entrá en WordPress → **Recursos y bibliotecas → Añadir Entrada de recurso**. Es un menú propio, separado de Summa Scientiae.
2. Escribí el título y el contenido en el editor. Podés añadir párrafos, imágenes, listas, enlaces a bibliotecas, libros o documentos y archivos descargables con el bloque Archivo.
3. En **Área del recurso**, elegí una de las cuatro opciones: Biblioteca de la ciencia, Para comprender mejor la ciencia, Acceso abierto al conocimiento o La ciencia en imágenes y relatos.
4. Completá el **Extracto** con un resumen para la tarjeta. La imagen destacada es opcional: si no elegís una, se usa la ilustración del área. El tiempo de lectura y las etiquetas también son opcionales.
5. Pulsá **Publicar**. Los visitantes podrán abrir la tarjeta del área en Summa y elegir la publicación para leerla completa. Cada área admite varias publicaciones.

Para editar una publicación, abrí **Recursos y bibliotecas → Todas las entradas**, elegí su título y pulsá **Actualizar** al terminar. Los borradores, las entradas privadas y las enviadas a la papelera no aparecen en el sitio público. La caché del sitio puede demorar unos minutos en reflejar los cambios.

## Editar las cuatro tarjetas

En **Páginas → Ajustes del sitio → Summa: recursos recomendados**, elegí primero el campo **Área vinculada** y luego editá el título, la descripción o la imagen. Así el enlace se conserva aunque cambies el título o reordenes las tarjetas. Las filas antiguas con sus títulos originales se reconocen automáticamente.

Las tarjetas abren `/recursos/<área>`; cada publicación se lee en `/recursos/<área>/<slug>`. Un área sin publicaciones muestra un aviso. Las URL de entradas inexistentes o despublicadas devuelven 404.

## Activación técnica

1. Subir la versión actualizada de `wordpress-config/mu-plugins/site-content.php` a `wp-content/mu-plugins/site-content.php` del WordPress del cliente. Guardar una copia del archivo anterior antes de sustituirlo. ACF debe estar activo, igual que para Summa Scientiae.
2. Comprobar que aparece **Recursos y bibliotecas** en el menú y que `/wp-json/wp/v2/recurso` responde con una lista (vacía hasta que haya publicaciones).
3. Desplegar el frontend de esta misma versión. El despliegue del frontend no actualiza el archivo PHP del CMS.
4. Publicar contenido real y comprobar tarjeta del área → listado → detalle. No hace falta ejecutar la siembra ni crear entradas de ejemplo.

El tipo de contenido es `recurso`; su campo ACF `category` guarda el identificador estable del área. Las imágenes y textos de las tarjetas siguen en `summa_areas`, con el nuevo campo opcional `slug`. No se modifican las entradas existentes de `summa`.
