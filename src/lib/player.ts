// Reproductor de las páginas de podcast y multimedia: el primer video o audio
// del cuerpo pasa al recuadro de arriba (en lugar del placeholder) y se quita
// del cuerpo para no mostrarse dos veces.
// - YouTube y Spotify: WordPress ya convierte en <iframe> la URL pegada sola.
// - Facebook: WordPress no lo incrusta (deja la URL o el enlace), así que se
//   arma el iframe de su plugin de video a partir de la URL.
export interface Player {
  src: string
  audio: boolean
}

const BLOCK = /<(figure|p)\b[^>]*>[\s\S]*?<\/\1>|<iframe\b[\s\S]*?<\/iframe>/g
const EMBED_SRC = /<iframe\b[^>]*\bsrc="(https:\/\/(?:www\.youtube(?:-nocookie)?\.com|open\.spotify\.com)\/[^"]+)"/
const FACEBOOK_URL = /^https:\/\/(?:www\.|m\.|web\.)?facebook\.com\/\S+$/

const text = (html: string) => html.replace(/<[^>]+>/g, '').replaceAll('&nbsp;', ' ').trim()

function playerSrc(block: string): string | undefined {
  const embed = EMBED_SRC.exec(block)?.[1]
  if (embed) return embed.replaceAll('&amp;', '&')
  // Solo una URL de Facebook sola en su bloque (enlazada o no), no una
  // mención dentro de un párrafo con más texto.
  const url = text(block).replaceAll('&amp;', '&')
  if (FACEBOOK_URL.test(url)) {
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`
  }
}

export function extractPlayer(html: string | undefined): { player?: Player; body?: string } {
  for (const [block] of html?.matchAll(BLOCK) ?? []) {
    const src = playerSrc(block)
    if (!src) continue
    const rest = html!.replace(block, '')
    // Sin nada más que mostrar, el cuerpo queda vacío y la vista usa el resumen.
    const empty = !text(rest) && !/<(img|iframe)\b/.test(rest)
    return { player: { src, audio: src.startsWith('https://open.spotify.com/') }, body: empty ? undefined : rest }
  }
  return { body: html }
}
