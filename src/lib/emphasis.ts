/**
 * Convierte marcadores `_palabra clave_` en <em class="accent-em"> para
 * resaltar términos en cursiva + color de acento.
 *
 * Devuelve una cadena HTML segura para usar con `set:html` en Astro.
 * El contenido proviene de fuentes de confianza (constantes del sitio o el
 * CMS del propio autor), por lo que no se escapan otras entidades.
 *
 * Uso: <span set:html={emphasize('Pensar _la ciencia_')} />
 */
export function emphasize(text: string): string {
  return text.replace(/_(.+?)_/g, '<em class="accent-em">$1</em>')
}

/**
 * Quita los marcadores `_..._` y devuelve texto plano.
 *
 * Para destinos que no admiten HTML —una `meta description`, un `alt`, un
 * `title`—, donde `emphasize()` inyectaría una etiqueta `<em>` literal en un
 * atributo. Sin esto, los guiones bajos viajan crudos al snippet de Google.
 *
 * Uso: <Layout description={plain(site.author.intro[0])} />
 */
export function plain(text: string): string {
  return text.replace(/_(.+?)_/g, '$1')
}
