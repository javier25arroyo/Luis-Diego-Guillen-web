# Revisión: textos implementados vs. PDF "Frases y textos fijos de la página para modificar"

> Fuente: `D:\Documentos\Trabajo\Sitio-Web-Diego\Frases y textos fijos de la página para modificar.pdf`
> Commit de referencia: `8f63f45` (branch `enhance/text`)

Este documento lista **únicamente los textos que no quedaron idénticos, carácter por carácter, al PDF**, y por qué. Todo lo que no aparece aquí se implementó tal cual el PDF lo pide.

---

## 1. Portada — bajada bajo "Pensar la ciencia para comprender el mundo"

- **PDF:** "...mediante una comunicación rigurosa, clara y abierta al diálogo democrático" (sin punto final).
- **Implementado:** se agregó un punto final al cierre de la oración.
- **Por qué:** el PDF parece haber perdido la puntuación de cierre al extraer el texto de la maquetación original. Le puse el punto para que la oración quede completa. Si el cliente quería el texto literalmente sin punto, se puede revertir en un segundo.

## 2. Summa Scientiae — texto bajo el título (portada y `/summa`)

- **PDF:** "...como forma de conocimiento, práctica social y herramienta para decidir mejor."
- **Implementado:** "...como forma de _conocimiento_, práctica social y herramienta para decidir mejor." (la palabra "conocimiento" lleva un marcador que el sitio convierte en cursiva con color de acento).
- **Por qué:** es la convención tipográfica que ya tenía ese mismo texto en el sitio antes de este cambio (resaltar una palabra clave). No cambia el contenido, solo mantiene el estilo visual existente. Se puede quitar el énfasis si se prefiere texto plano.

## 3. Pie de página — misión + licencia de contenido

- **PDF:** el texto viene en bloques separados (párrafo de misión, luego "Licencia de contenido:" con su propio texto, luego "Aviso de integridad científica:" aparte).
- **Implementado:** el párrafo de misión y el de licencia quedaron **fusionados en un solo bloque de texto corrido**, sin separación visual entre ellos. El aviso de integridad científica sí quedó como bloque aparte, igual que en el PDF.
- **Por qué:** el campo del pie de página en el editor (WordPress) es un cuadro de texto simple, sin formato enriquecido — no admite saltos de párrafo ni HTML. Para no tener que rediseñar ese campo (cambio de estructura, fuera del pedido original), fusioné misión + licencia en un párrafo continuo y agregué un punto después de "(CC BY-NC-ND 4.0)" para que la frase fusionada tenga sentido gramatical.
- **Además, dos cambios de contenido no pedidos explícitamente pero necesarios por lo anterior:**
  - Se **eliminó** la línea "© [año] Luis Diego Guillén. Contenido bajo licencia CC BY-NC-ND 4.0." que existía antes del cambio. El PDF no la incluye en el texto nuevo, así que no la conservé.
  - El PDF muestra "Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0)" como enlace (subrayado/azul). En el pie de página quedó como **texto plano, sin hipervínculo**, por la misma limitación del campo (no admite HTML). El enlace si existe en la página `/politica`, donde el campo correspondiente sí es de texto enriquecido.

## 4. Contáctenos — texto bajo el título

- **PDF:** dos párrafos separados (la pregunta, y luego la invitación a participar).
- **Implementado:** un solo campo de contenido con la etiqueta `<br /><br />` insertada en el texto para forzar el salto visual entre ambas oraciones.
- **Por qué:** ese campo si admite HTML simple (a diferencia del pie de página), así que el salto de línea se ve igual que en el PDF. La única salvedad: si el cliente edita este texto desde el panel de WordPress, va a ver literalmente `<br /><br />` en medio del texto en vez de una línea en blanco — es un detalle técnico del editor, no afecta lo que ve el visitante del sitio.

## 5. Contáctenos — aviso antes de la casilla de privacidad

- **PDF:** trae una línea de encabezado suelta, "Política de privacidad y protección de datos.", **antes** de la oración "Antes de enviar este formulario, le recomendamos leer nuestra Política de privacidad y protección de datos."
- **Implementado:** no agregué esa línea de encabezado suelta. Solo quedó la oración, con "Política de privacidad y protección de datos" como enlace hacia `/politica`.
- **Por qué:** decisión mía — me pareció repetitivo mostrar la misma frase dos veces seguidas (una vez como título y otra como texto del enlace, una línea después). Si el cliente quiere el encabezado visible igual, es un cambio de un minuto.

## 6. Suscríbase — texto bajo el título

- **PDF:** la pregunta y la oferta de suscripción parecen ir en líneas separadas.
- **Implementado:** quedaron corridas en el mismo párrafo, sin salto de línea entre ellas (a diferencia del punto 4, donde sí usé `<br />` para Contáctenos).
- **Por qué:** inconsistencia mía — en esta página el texto está escrito directo en la plantilla (no en un campo del CMS), así que un salto de línea ahí sí era igual de fácil de aplicar. No lo hice por descuido de mantener el mismo criterio en ambas páginas. Se puede igualar a Contáctenos sin problema.
- **Adicional:** el texto anterior de esa página decía "Reciba cada nuevo artículo, **episodio** y publicación... **Sin ruido y sin uso comercial de sus datos**." El PDF no incluye ni la palabra "episodio" ni esa última frase sobre privacidad de datos, así que ambas se quitaron siguiendo el texto nuevo tal cual. No es un error, pero se pierde esa frase de garantía de privacidad que antes estaba.

## 7. Suscríbase — aviso y casilla de privacidad (texto no dado explícitamente en el PDF)

- **PDF:** solo indica "Es importante también aquí la casilla de aceptación de la Política de Privacidad y el enlace que conduzca a ella", sin dar la redacción exacta para esta página.
- **Implementado:** reutilicé literalmente el mismo aviso y el mismo texto de casilla que el PDF sí da de forma exacta para Contáctenos ("Antes de enviar este formulario..." + "Declaro haber leído y aceptado...").
- **Por qué:** era la opción más consistente ante la falta de texto exacto para este caso puntual. Si el cliente prefiere una redacción distinta para Suscríbase, hay que pedirla.

## 8. "/summa" — eliminación de la etiqueta "El proyecto"

- **PDF:** "Eliminar la frase El proyecto."
- **Implementado:** se quitó la etiqueta visible en pantalla. El valor "El proyecto" **se mantiene en el código** como descripción corta para redes sociales (metaetiqueta `og:description`) de esa página — no es visible para quien navega el sitio, pero sigue existiendo en el HTML de esa página.
- **Por qué:** el PDF muestra una captura de pantalla de la etiqueta visible; interpreté que el pedido era sobre lo que se ve en pantalla, no sobre metadatos técnicos invisibles. Si se prefiere quitarla de ahí también, es un cambio menor.

---

### Resumen rápido

| # | Dónde | Tipo de diferencia |
|---|-------|---------------------|
| 1 | Portada, bajada | Puntuación agregada |
| 2 | Summa Scientiae (x2) | Estilo (énfasis tipográfico), no contenido |
| 3 | Pie de página | Estructura fusionada + contenido quitado (copyright) + enlace no aplicado |
| 4 | Contáctenos, intro | Salto de línea vía HTML embebido |
| 5 | Contáctenos, aviso privacidad | Encabezado suelto omitido |
| 6 | Suscríbase, intro | Sin salto de línea (inconsistente con Contáctenos) + frase de privacidad anterior perdida |
| 7 | Suscríbase, aviso privacidad | Texto no dado por el PDF, reutilizado de Contáctenos |
| 8 | /summa, eyebrow | Sigue en el código como metadato invisible |
