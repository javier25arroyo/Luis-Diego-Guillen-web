import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Vitest no procesa .mdx: el adaptador MDX real se sustituye por un doble con las dos
// obras permanentes y una muestra que NUNCA debe salir del respaldo.
vi.mock('./adapters/mdx', () => {
  const pub = (slug: string) => ({ id: slug, slug, cat: 'novelas', title: slug, genre: '', year: '', pages: 0, publisher: '', backcover: '' })
  const all = [pub('el-nectar-de-las-tinieblas'), pub('la-alquimia-de-la-bestia'), pub('el-espiritu-de-la-ciencia')]
  return {
    MdxAdapter: class {
      async getPublications() {
        return all
      }
      async getPublication(slug: string) {
        return all.find((p) => p.slug === slug) ?? null
      }
    },
  }
})

const API = 'https://cms.example.com/wp-json/wp/v2'

async function loadRepository(apiUrl = API) {
  vi.stubEnv('VITE_CMS', 'wordpress')
  vi.stubEnv('VITE_WORDPRESS_API_URL', apiUrl)
  vi.resetModules()
  return (await import('./index')).repository
}

function wpResponds(body: unknown[]) {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, json: async () => body } as Response)
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

// Regla: WordPress manda. El código solo respalda cuando WordPress NO responde;
// si responde sin una entrada (borrador, papelera, aún no cargada), no se resucita.
describe('respaldo permanente cuando WordPress no responde', () => {
  it('red caída: muestra las reseñas reales de las obras permanentes y no las ficticias', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'))
    const repository = await loadRepository()
    const reviews = await repository.getReviews()
    expect(reviews.map((r) => r.id)).toEqual(['r7', 'r5', 'r6'])
    expect(reviews.every((r) => r.url !== '#')).toBe(true)
  })

  it('red caída: solo las dos obras permanentes, nunca las muestras', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'))
    const repository = await loadRepository()
    const pubs = await repository.getPublications()
    expect(pubs.map((p) => p.slug)).toEqual(['el-nectar-de-las-tinieblas', 'la-alquimia-de-la-bestia'])
    await expect(repository.getPublication('la-alquimia-de-la-bestia')).resolves.toMatchObject({ slug: 'la-alquimia-de-la-bestia' })
    await expect(repository.getPublication('el-espiritu-de-la-ciencia')).resolves.toBeNull()
  })

  it('URL de WordPress sin configurar cuenta como fallo (respaldo)', async () => {
    const repository = await loadRepository('')
    const reviews = await repository.getReviews()
    expect(reviews.map((r) => r.id)).toEqual(['r7', 'r5', 'r6'])
  })

  it('error HTTP del CMS cuenta como fallo (respaldo)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 502 } as Response)
    const repository = await loadRepository()
    const pubs = await repository.getPublications()
    expect(pubs).toHaveLength(2)
  })
})

describe('WordPress responde: el código no resucita nada', () => {
  it('sin publicaciones ni reseñas en WP, no hay ninguna (no se reinyectan p7/p8 ni r5–r7)', async () => {
    wpResponds([])
    const repository = await loadRepository()
    await expect(repository.getPublications()).resolves.toEqual([])
    await expect(repository.getPublication('el-nectar-de-las-tinieblas')).resolves.toBeNull()
    await expect(repository.getReviews()).resolves.toEqual([])
  })

  it('muestra lo que WP devuelve tal cual, sin mezclar la copia del código', async () => {
    wpResponds([
      {
        id: 9,
        slug: 'la-alquimia-de-la-bestia',
        date: '2017-01-01T00:00:00',
        title: { rendered: 'Título editado en WP' },
        acf: { cat: 'novelas' },
      },
    ])
    const repository = await loadRepository()
    const pubs = await repository.getPublications()
    expect(pubs.map((p) => p.title)).toEqual(['Título editado en WP'])
  })
})
