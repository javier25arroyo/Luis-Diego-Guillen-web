import { describe, it, expect } from 'vitest'
import { extractPlayer } from './player'

describe('extractPlayer', () => {
  it('saca el embed de YouTube de WordPress del cuerpo', () => {
    const embed =
      '<figure class="wp-block-embed is-provider-youtube"><div class="wp-block-embed__wrapper">\n<iframe title="x" width="500" height="281" src="https://www.youtube.com/embed/dQw4w9WgXcQ?feature=oembed&amp;a=1"></iframe>\n</div></figure>'
    const { player, body } = extractPlayer(`${embed}<p>Charla en la Biblioteca.</p>`)
    expect(player).toEqual({ src: 'https://www.youtube.com/embed/dQw4w9WgXcQ?feature=oembed&a=1', audio: false })
    expect(body).toBe('<p>Charla en la Biblioteca.</p>')
  })

  it('marca Spotify como audio', () => {
    const { player } = extractPlayer('<p><iframe src="https://open.spotify.com/embed/episode/abc?utm_source=oembed"></iframe></p>')
    expect(player?.audio).toBe(true)
  })

  it('arma el plugin de Facebook desde un enlace solo en su párrafo', () => {
    const fb = 'https://www.facebook.com/watch/?v=1164592684737097'
    const { player, body } = extractPlayer(`<p class="wp-block-paragraph"><a href="${fb}">${fb}</a></p>\n\n<p class="wp-block-paragraph"></p>`)
    expect(player?.src).toBe(`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(fb)}&show_text=false`)
    expect(body).toBeUndefined()
  })

  it('deja el cuerpo intacto si Facebook solo se menciona o no hay video', () => {
    const html = '<p>Véalo en https://www.facebook.com/watch/?v=1 o en la Biblioteca.</p>'
    expect(extractPlayer(html)).toEqual({ body: html })
    expect(extractPlayer(undefined)).toEqual({ body: undefined })
  })
})
