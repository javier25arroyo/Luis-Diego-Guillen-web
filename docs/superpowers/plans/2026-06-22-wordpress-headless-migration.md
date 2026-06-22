# WordPress Headless Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add WordPress headless as a first-class CMS source while preserving the current React/Vite frontend, routes, and MDX fallback.

**Architecture:** Keep the existing `ContentRepository` boundary. Add pure WordPress REST mapping functions, a `WordPressAdapter`, environment-based repository selection, local mapper tests, and operational documentation for WordPress CPT/ACF setup and editorial publishing.

**Tech Stack:** React 19, Vite 8, TypeScript 6, WordPress REST API, ACF, Vitest, pnpm.

---

## File Structure

- Modify: `package.json` to add a test script and Vitest.
- Create: `src/content/adapters/wordpress.types.ts` for WordPress REST and ACF response shapes.
- Create: `src/content/adapters/wordpress.mappers.ts` for pure REST-to-domain normalization.
- Create: `src/content/adapters/wordpress.mappers.test.ts` for fixture-driven mapper tests.
- Create: `src/content/adapters/wordpress.ts` for the `ContentRepository` implementation backed by WordPress REST.
- Create: `src/content/adapters/wordpress.test.ts` for adapter fetch/error behavior.
- Modify: `src/content/index.ts` to enable `VITE_CMS=wordpress`.
- Create or modify: `.env.example` to document WordPress variables.
- Create: `scripts/wordpress/build-content-inventory.mjs` to inventory local MDX content before import.
- Create: `docs/wordpress/content-model.md` to document CPT and ACF setup.
- Create: `docs/wordpress/editorial-guide.md` to document the client publishing flow.
- Create: `docs/wordpress/migration-checklist.md` to document validation and cutover.

---

### Task 1: Add Test Tooling

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Update `package.json` scripts and dev dependency**

Replace the current `scripts` and `devDependencies` sections with this shape, preserving all existing dependency versions and adding `test` plus `vitest`:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run"
  },
  "devDependencies": {
    "@mdx-js/rollup": "^3.1.1",
    "@tailwindcss/vite": "^4.3.1",
    "@types/react": "^19.2.17",
    "@types/react-dom": "^19.2.3",
    "@vitejs/plugin-react": "^6.0.2",
    "remark-frontmatter": "^5.0.0",
    "remark-mdx-frontmatter": "^5.2.0",
    "tailwindcss": "^4.3.1",
    "typescript": "^6.0.3",
    "vite": "^8.0.16",
    "vitest": "^4.0.0"
  }
}
```

- [ ] **Step 2: Install dependencies**

Run:

```powershell
pnpm install
```

Expected:

```text
Done
```

- [ ] **Step 3: Verify no tests exist yet or Vitest exits cleanly after later test files are added**

Run:

```powershell
pnpm test
```

Expected before tests exist:

```text
No test files found
```

If Vitest returns non-zero because no test files exist, continue to Task 2 and use the first real test run as the verification point.

- [ ] **Step 4: Commit**

```powershell
git add package.json pnpm-lock.yaml
git commit -m "test: agregar vitest para adaptadores de contenido"
```

---

### Task 2: Define WordPress REST Types And Mapper Tests

**Files:**
- Create: `src/content/adapters/wordpress.types.ts`
- Create: `src/content/adapters/wordpress.mappers.test.ts`

- [ ] **Step 1: Create WordPress REST type definitions**

Create `src/content/adapters/wordpress.types.ts`:

```ts
export interface WordPressRenderedField {
  rendered?: string
}

export interface WordPressFeaturedMedia {
  source_url?: string
  alt_text?: string
}

export interface WordPressEmbedded {
  'wp:featuredmedia'?: WordPressFeaturedMedia[]
}

export interface WordPressPost<TAcf extends Record<string, unknown> = Record<string, unknown>> {
  id: number
  slug: string
  date: string
  title?: WordPressRenderedField
  excerpt?: WordPressRenderedField
  content?: WordPressRenderedField
  acf?: TAcf
  _embedded?: WordPressEmbedded
}

export interface WordPressArticleAcf {
  category?: string
  read_time?: string
  reads?: number | string
  tags?: string[] | string
}

export interface WordPressPublicationAcf {
  cat?: string
  genre?: string
  year?: string | number
  pages?: number | string
  publisher?: string
  awards?: string
  backcover?: string
  review?: string
}

export interface WordPressMediaAcf {
  category?: string
  duration?: string
  plays?: number | string
  excerpt?: string
}

export interface WordPressReviewAcf {
  source?: string
  date_label?: string
  about?: string
  url?: string
}
```

- [ ] **Step 2: Write failing mapper tests**

Create `src/content/adapters/wordpress.mappers.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import type {
  WordPressArticleAcf,
  WordPressMediaAcf,
  WordPressPost,
  WordPressPublicationAcf,
  WordPressReviewAcf,
} from './wordpress.types'
import {
  mapWordPressArticle,
  mapWordPressMediaItem,
  mapWordPressPublication,
  mapWordPressReview,
} from './wordpress.mappers'

describe('WordPress mappers', () => {
  it('maps an article REST response to the local Article model', () => {
    const post: WordPressPost<WordPressArticleAcf> = {
      id: 101,
      slug: 'el-cerebro-que-se-cuenta-historias',
      date: '2026-06-08T10:00:00',
      title: { rendered: 'El cerebro que se cuenta historias' },
      excerpt: { rendered: '<p>Por que la mente humana construye narrativas.</p>' },
      content: { rendered: '<p>Contenido del articulo</p>' },
      acf: {
        category: 'Psicologia y cognicion',
        read_time: '9 min',
        reads: '1284',
        tags: ['cognicion', 'narrativa', 'sesgos'],
      },
    }

    expect(mapWordPressArticle(post)).toEqual({
      id: '101',
      slug: 'el-cerebro-que-se-cuenta-historias',
      category: 'Psicologia y cognicion',
      title: 'El cerebro que se cuenta historias',
      date: '2026-06-08',
      readTime: '9 min',
      reads: 1284,
      excerpt: 'Por que la mente humana construye narrativas.',
      tags: ['cognicion', 'narrativa', 'sesgos'],
      body: '<p>Contenido del articulo</p>',
    })
  })

  it('maps a publication REST response to the local Publication model', () => {
    const post: WordPressPost<WordPressPublicationAcf> = {
      id: 201,
      slug: 'el-espiritu-de-la-ciencia',
      date: '2024-01-01T00:00:00',
      title: { rendered: 'El espiritu de la ciencia' },
      acf: {
        cat: 'divulgacion',
        genre: 'Divulgacion cientifica',
        year: 2024,
        pages: '312',
        publisher: 'Editorial Summa',
        awards: '',
        backcover: 'Un recorrido por la ciencia como forma de conocimiento.',
        review: 'Una defensa lucida de la razon.',
      },
    }

    expect(mapWordPressPublication(post)).toEqual({
      id: '201',
      slug: 'el-espiritu-de-la-ciencia',
      cat: 'divulgacion',
      title: 'El espiritu de la ciencia',
      genre: 'Divulgacion cientifica',
      year: '2024',
      pages: 312,
      publisher: 'Editorial Summa',
      awards: undefined,
      backcover: 'Un recorrido por la ciencia como forma de conocimiento.',
      review: 'Una defensa lucida de la razon.',
    })
  })

  it('maps podcast and multimedia REST responses to the local media model', () => {
    const post: WordPressPost<WordPressMediaAcf> = {
      id: 301,
      slug: 'que-hace-que-algo-sea-ciencia',
      date: '2026-05-24T08:00:00',
      title: { rendered: 'Que hace que algo sea ciencia' },
      excerpt: { rendered: '<p>Conversacion sobre demarcacion.</p>' },
      acf: {
        category: 'El espiritu de la ciencia',
        duration: '42 min',
        plays: '3120',
      },
    }

    expect(mapWordPressMediaItem(post)).toEqual({
      id: '301',
      slug: 'que-hace-que-algo-sea-ciencia',
      category: 'El espiritu de la ciencia',
      title: 'Que hace que algo sea ciencia',
      date: '2026-05-24',
      duration: '42 min',
      plays: 3120,
      excerpt: 'Conversacion sobre demarcacion.',
    })
  })

  it('maps a review REST response to the local Review model', () => {
    const post: WordPressPost<WordPressReviewAcf> = {
      id: 401,
      slug: 'una-defensa-lucida',
      date: '2026-05-01T08:00:00',
      title: { rendered: 'Una defensa lucida de la razon' },
      acf: {
        source: 'Revista de Cultura Cientifica',
        date_label: 'mayo 2026',
        about: 'El espiritu de la ciencia',
        url: 'https://example.com/resena',
      },
    }

    expect(mapWordPressReview(post)).toEqual({
      id: '401',
      title: 'Una defensa lucida de la razon',
      source: 'Revista de Cultura Cientifica',
      date: 'mayo 2026',
      about: 'El espiritu de la ciencia',
      url: 'https://example.com/resena',
    })
  })
})
```

- [ ] **Step 3: Run tests to verify failure**

Run:

```powershell
pnpm test -- src/content/adapters/wordpress.mappers.test.ts
```

Expected:

```text
FAIL src/content/adapters/wordpress.mappers.test.ts
Cannot find module './wordpress.mappers'
```

---

### Task 3: Implement WordPress Mappers

**Files:**
- Create: `src/content/adapters/wordpress.mappers.ts`
- Test: `src/content/adapters/wordpress.mappers.test.ts`

- [ ] **Step 1: Create mapper implementation**

Create `src/content/adapters/wordpress.mappers.ts`:

```ts
import type { Article, Multimedia, Podcast, PubCategory, Publication, Review } from '../types'
import type {
  WordPressArticleAcf,
  WordPressMediaAcf,
  WordPressPost,
  WordPressPublicationAcf,
  WordPressReviewAcf,
} from './wordpress.types'

function stripHtml(value: string | undefined): string {
  if (!value) return ''
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .trim()
}

function rendered(value: { rendered?: string } | undefined): string {
  return stripHtml(value?.rendered)
}

function renderedHtml(value: { rendered?: string } | undefined): string | undefined {
  const html = value?.rendered?.trim()
  return html ? html : undefined
}

function dateOnly(value: string | undefined): string {
  if (!value) return ''
  return value.slice(0, 10)
}

function numberValue(value: number | string | undefined): number {
  if (typeof value === 'number') return value
  if (typeof value === 'string') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
  }
  return 0
}

function stringValue(value: number | string | undefined): string {
  if (typeof value === 'number') return String(value)
  return value?.trim() ?? ''
}

function optionalString(value: string | undefined): string | undefined {
  const clean = value?.trim()
  return clean ? clean : undefined
}

function tagList(value: string[] | string | undefined): string[] {
  if (Array.isArray(value)) return value.filter(Boolean)
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)
  }
  return []
}

export function mapWordPressArticle(post: WordPressPost<WordPressArticleAcf>): Article {
  return {
    id: String(post.id),
    slug: post.slug,
    category: post.acf?.category ?? '',
    title: rendered(post.title),
    date: dateOnly(post.date),
    readTime: post.acf?.read_time ?? '',
    reads: numberValue(post.acf?.reads),
    excerpt: rendered(post.excerpt),
    tags: tagList(post.acf?.tags),
    body: renderedHtml(post.content),
  }
}

export function mapWordPressPublication(post: WordPressPost<WordPressPublicationAcf>): Publication {
  return {
    id: String(post.id),
    slug: post.slug,
    cat: (post.acf?.cat ?? 'divulgacion') as PubCategory,
    title: rendered(post.title),
    genre: post.acf?.genre ?? '',
    year: stringValue(post.acf?.year),
    pages: numberValue(post.acf?.pages),
    publisher: post.acf?.publisher ?? '',
    awards: optionalString(post.acf?.awards),
    backcover: post.acf?.backcover ?? '',
    review: optionalString(post.acf?.review),
  }
}

export function mapWordPressMediaItem(post: WordPressPost<WordPressMediaAcf>): Podcast | Multimedia {
  return {
    id: String(post.id),
    slug: post.slug,
    category: post.acf?.category ?? '',
    title: rendered(post.title),
    date: dateOnly(post.date),
    duration: post.acf?.duration ?? '',
    plays: numberValue(post.acf?.plays),
    excerpt: post.acf?.excerpt ?? rendered(post.excerpt),
  }
}

export function mapWordPressReview(post: WordPressPost<WordPressReviewAcf>): Review {
  return {
    id: String(post.id),
    title: rendered(post.title),
    source: post.acf?.source ?? '',
    date: post.acf?.date_label ?? dateOnly(post.date),
    about: post.acf?.about ?? '',
    url: post.acf?.url ?? '#',
  }
}
```

- [ ] **Step 2: Run mapper tests**

Run:

```powershell
pnpm test -- src/content/adapters/wordpress.mappers.test.ts
```

Expected:

```text
PASS src/content/adapters/wordpress.mappers.test.ts
```

- [ ] **Step 3: Commit**

```powershell
git add src/content/adapters/wordpress.types.ts src/content/adapters/wordpress.mappers.ts src/content/adapters/wordpress.mappers.test.ts package.json pnpm-lock.yaml
git commit -m "feat: normalizar contenido de WordPress"
```

---

### Task 4: Add WordPress Adapter Tests

**Files:**
- Create: `src/content/adapters/wordpress.test.ts`
- Create later: `src/content/adapters/wordpress.ts`

- [ ] **Step 1: Write failing adapter tests**

Create `src/content/adapters/wordpress.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WordPressAdapter } from './wordpress'

describe('WordPressAdapter', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('fetches articles from the configured WordPress REST endpoint', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: 101,
          slug: 'el-cerebro-que-se-cuenta-historias',
          date: '2026-06-08T10:00:00',
          title: { rendered: 'El cerebro que se cuenta historias' },
          excerpt: { rendered: '<p>Resumen</p>' },
          acf: {
            category: 'Psicologia y cognicion',
            read_time: '9 min',
            reads: 1284,
            tags: ['cognicion'],
          },
        },
      ],
    } as Response)

    const adapter = new WordPressAdapter('https://cms.example.com/wp-json/wp/v2')
    const articles = await adapter.getArticles()

    expect(fetchMock).toHaveBeenCalledWith(
      'https://cms.example.com/wp-json/wp/v2/articulo?_embed=1&per_page=100',
      { headers: { Accept: 'application/json' } },
    )
    expect(articles).toHaveLength(1)
    expect(articles[0]?.slug).toBe('el-cerebro-que-se-cuenta-historias')
  })

  it('returns null when a detail endpoint returns an empty collection', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [],
    } as Response)

    const adapter = new WordPressAdapter('https://cms.example.com/wp-json/wp/v2')

    await expect(adapter.getArticle('missing')).resolves.toBeNull()
  })

  it('returns an empty list when WordPress is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'))

    const adapter = new WordPressAdapter('https://cms.example.com/wp-json/wp/v2')

    await expect(adapter.getArticles()).resolves.toEqual([])
  })
})
```

- [ ] **Step 2: Run tests to verify failure**

Run:

```powershell
pnpm test -- src/content/adapters/wordpress.test.ts
```

Expected:

```text
FAIL src/content/adapters/wordpress.test.ts
Cannot find module './wordpress'
```

---

### Task 5: Implement WordPressAdapter

**Files:**
- Create: `src/content/adapters/wordpress.ts`
- Test: `src/content/adapters/wordpress.test.ts`

- [ ] **Step 1: Create adapter implementation**

Create `src/content/adapters/wordpress.ts`:

```ts
import type { Article, Multimedia, Podcast, PubCategory, Publication, Review } from '../types'
import type { ContentRepository } from '../repository'
import {
  mapWordPressArticle,
  mapWordPressMediaItem,
  mapWordPressPublication,
  mapWordPressReview,
} from './wordpress.mappers'
import type {
  WordPressArticleAcf,
  WordPressMediaAcf,
  WordPressPost,
  WordPressPublicationAcf,
  WordPressReviewAcf,
} from './wordpress.types'

type Mapper<TPost, TResult> = (post: TPost) => TResult

const DEFAULT_PER_PAGE = 100

export class WordPressAdapter implements ContentRepository {
  private baseUrl: string

  constructor(baseUrl = import.meta.env.VITE_WORDPRESS_API_URL ?? '') {
    this.baseUrl = baseUrl.replace(/\/$/, '')
  }

  async getArticles(): Promise<Article[]> {
    return this.getCollection<WordPressPost<WordPressArticleAcf>, Article>('articulo', mapWordPressArticle)
  }

  async getArticle(slug: string): Promise<Article | null> {
    return this.getSingle<WordPressPost<WordPressArticleAcf>, Article>('articulo', slug, mapWordPressArticle)
  }

  async getPublications(cat?: PubCategory): Promise<Publication[]> {
    const publications = await this.getCollection<WordPressPost<WordPressPublicationAcf>, Publication>(
      'publicacion',
      mapWordPressPublication,
    )
    return cat ? publications.filter((publication) => publication.cat === cat) : publications
  }

  async getPublication(slug: string): Promise<Publication | null> {
    return this.getSingle<WordPressPost<WordPressPublicationAcf>, Publication>(
      'publicacion',
      slug,
      mapWordPressPublication,
    )
  }

  async getPodcasts(): Promise<Podcast[]> {
    return this.getCollection<WordPressPost<WordPressMediaAcf>, Podcast>('podcast', mapWordPressMediaItem)
  }

  async getPodcast(slug: string): Promise<Podcast | null> {
    return this.getSingle<WordPressPost<WordPressMediaAcf>, Podcast>('podcast', slug, mapWordPressMediaItem)
  }

  async getMultimedia(): Promise<Multimedia[]> {
    return this.getCollection<WordPressPost<WordPressMediaAcf>, Multimedia>('multimedia', mapWordPressMediaItem)
  }

  async getMultimediaItem(slug: string): Promise<Multimedia | null> {
    return this.getSingle<WordPressPost<WordPressMediaAcf>, Multimedia>('multimedia', slug, mapWordPressMediaItem)
  }

  async getReviews(): Promise<Review[]> {
    return this.getCollection<WordPressPost<WordPressReviewAcf>, Review>('resena', mapWordPressReview)
  }

  private async getCollection<TPost, TResult>(postType: string, mapper: Mapper<TPost, TResult>): Promise<TResult[]> {
    if (!this.baseUrl) return []

    try {
      const posts = await this.request<TPost[]>(`${postType}?_embed=1&per_page=${DEFAULT_PER_PAGE}`)
      return posts.map(mapper)
    } catch {
      return []
    }
  }

  private async getSingle<TPost, TResult>(
    postType: string,
    slug: string,
    mapper: Mapper<TPost, TResult>,
  ): Promise<TResult | null> {
    if (!this.baseUrl) return null

    try {
      const posts = await this.request<TPost[]>(
        `${postType}?_embed=1&slug=${encodeURIComponent(slug)}&per_page=1`,
      )
      return posts[0] ? mapper(posts[0]) : null
    } catch {
      return null
    }
  }

  private async request<T>(path: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}/${path}`, {
      headers: { Accept: 'application/json' },
    })

    if (!response.ok) {
      throw new Error(`WordPress request failed with status ${response.status}`)
    }

    return response.json() as Promise<T>
  }
}
```

- [ ] **Step 2: Run adapter tests**

Run:

```powershell
pnpm test -- src/content/adapters/wordpress.test.ts
```

Expected:

```text
PASS src/content/adapters/wordpress.test.ts
```

- [ ] **Step 3: Run all content adapter tests**

Run:

```powershell
pnpm test -- src/content/adapters
```

Expected:

```text
PASS src/content/adapters/wordpress.mappers.test.ts
PASS src/content/adapters/wordpress.test.ts
```

- [ ] **Step 4: Commit**

```powershell
git add src/content/adapters/wordpress.ts src/content/adapters/wordpress.test.ts
git commit -m "feat: agregar adaptador headless de WordPress"
```

---

### Task 6: Wire WordPress Into Repository Selection

**Files:**
- Modify: `src/content/index.ts`

- [ ] **Step 1: Update repository selector**

Replace `src/content/index.ts` with:

```ts
import { MdxAdapter } from './adapters/mdx'
import { SanityAdapter } from './adapters/sanity'
import { WordPressAdapter } from './adapters/wordpress'
import type { ContentRepository } from './repository'

function createRepository(): ContentRepository {
  if (import.meta.env.VITE_CMS === 'wordpress') {
    return new WordPressAdapter()
  }

  if (import.meta.env.VITE_CMS === 'sanity') {
    return new SanityAdapter()
  }

  return new MdxAdapter()
}

export const repository: ContentRepository = createRepository()

export type { ContentRepository }
```

- [ ] **Step 2: Run TypeScript build**

Run:

```powershell
pnpm build
```

Expected:

```text
vite v
✓ built
```

- [ ] **Step 3: Commit**

```powershell
git add src/content/index.ts
git commit -m "feat: activar fuente de contenido WordPress"
```

---

### Task 7: Document Environment Variables

**Files:**
- Create or modify: `.env.example`

- [ ] **Step 1: Create or replace `.env.example`**

Create `.env.example` with:

```dotenv
# Content source: mdx, sanity, or wordpress.
VITE_CMS=mdx

# WordPress headless REST API base URL.
# Use the wp/v2 base path, not the public site URL.
VITE_WORDPRESS_API_URL=https://cms.example.com/wp-json/wp/v2

# Existing Sanity support remains available while WordPress migration is validated.
VITE_SANITY_PROJECT_ID=
VITE_SANITY_DATASET=production
```

- [ ] **Step 2: Verify the file is not ignored**

Run:

```powershell
git check-ignore -v .env.example
```

Expected:

```text
```

No output means `.env.example` is tracked normally.

- [ ] **Step 3: Commit**

```powershell
git add .env.example
git commit -m "docs: documentar variables de WordPress headless"
```

---

### Task 8: Add MDX Content Inventory Script

**Files:**
- Create: `scripts/wordpress/build-content-inventory.mjs`

- [ ] **Step 1: Create inventory script**

Create `scripts/wordpress/build-content-inventory.mjs`:

```js
import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const groups = [
  ['articles', 'src/data/articles'],
  ['publications', 'src/data/publications'],
  ['podcasts', 'src/data/podcasts'],
  ['multimedia', 'src/data/multimedia'],
]

function parseFrontmatter(source) {
  const match = source.match(/^---\n([\s\S]*?)\n---/)
  if (!match) return {}

  const data = {}
  for (const line of match[1].split('\n')) {
    const separator = line.indexOf(':')
    if (separator === -1) continue

    const key = line.slice(0, separator).trim()
    const raw = line.slice(separator + 1).trim()
    data[key] = parseValue(raw)
  }
  return data
}

function parseValue(raw) {
  if (raw.startsWith('[') && raw.endsWith(']')) {
    return raw
      .slice(1, -1)
      .split(',')
      .map((item) => item.trim().replace(/^"|"$/g, ''))
      .filter(Boolean)
  }

  return raw.replace(/^"|"$/g, '')
}

const inventory = {}

for (const [group, directory] of groups) {
  const files = await readdir(directory)
  inventory[group] = []

  for (const file of files.filter((name) => name.endsWith('.mdx')).sort()) {
    const source = await readFile(join(directory, file), 'utf8')
    const frontmatter = parseFrontmatter(source)
    inventory[group].push({
      file,
      id: frontmatter.id ?? '',
      slug: frontmatter.slug ?? '',
      title: frontmatter.title ?? '',
      date: frontmatter.date ?? '',
      category: frontmatter.category ?? frontmatter.cat ?? '',
    })
  }
}

await mkdir('docs/wordpress', { recursive: true })
await writeFile('docs/wordpress/content-inventory.json', `${JSON.stringify(inventory, null, 2)}\n`)

console.log('Wrote docs/wordpress/content-inventory.json')
```

- [ ] **Step 2: Run inventory script**

Run:

```powershell
node scripts/wordpress/build-content-inventory.mjs
```

Expected:

```text
Wrote docs/wordpress/content-inventory.json
```

- [ ] **Step 3: Inspect generated inventory**

Run:

```powershell
Get-Content -Raw docs\wordpress\content-inventory.json
```

Expected includes:

```json
"articles"
```

Expected includes:

```json
"publications"
```

Expected includes:

```json
"podcasts"
```

- [ ] **Step 4: Commit**

```powershell
git add scripts/wordpress/build-content-inventory.mjs docs/wordpress/content-inventory.json
git commit -m "chore: inventariar contenido para migracion WordPress"
```

---

### Task 9: Document WordPress Content Model

**Files:**
- Create: `docs/wordpress/content-model.md`

- [ ] **Step 1: Create content model documentation**

Create `docs/wordpress/content-model.md`:

```md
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

## Slugs

Los slugs deben conservar los valores actuales del frontend. Cambiar un slug rompe enlaces publicos.
```

- [ ] **Step 2: Commit**

```powershell
git add docs/wordpress/content-model.md
git commit -m "docs: definir modelo de contenido WordPress"
```

---

### Task 10: Document Client Editorial Flow

**Files:**
- Create: `docs/wordpress/editorial-guide.md`

- [ ] **Step 1: Create editorial guide**

Create `docs/wordpress/editorial-guide.md`:

```md
# Guia Editorial WordPress

## Publicar contenido

1. Entrar a WordPress Admin.
2. Abrir el tipo de contenido correcto: Articulos, Publicaciones, Podcasts, Multimedia o Resenas.
3. Crear una nueva entrada.
4. Completar titulo, slug, resumen, contenido y campos adicionales.
5. Subir imagen destacada si aplica.
6. Guardar como borrador para revisar.
7. Publicar o programar.

## Reglas editoriales

- No cambiar slugs de contenido ya publicado.
- Usar resumenes breves y claros.
- Completar todos los campos requeridos antes de publicar.
- Usar imagenes optimizadas antes de subirlas.
- Revisar la pagina publica despues de publicar.

## Estados

- Borrador: no aparece en el sitio publico.
- Programado: aparece despues de la fecha programada.
- Publicado: aparece en el sitio publico.

## Rol recomendado

El cliente debe usar rol `Editor`. El rol `Administrator` se reserva para mantenimiento tecnico.
```

- [ ] **Step 2: Commit**

```powershell
git add docs/wordpress/editorial-guide.md
git commit -m "docs: agregar guia editorial WordPress"
```

---

### Task 11: Document Migration And Cutover Checklist

**Files:**
- Create: `docs/wordpress/migration-checklist.md`

- [ ] **Step 1: Create migration checklist**

Create `docs/wordpress/migration-checklist.md`:

```md
# WordPress Headless Migration Checklist

## Antes de cargar contenido

- WordPress tiene HTTPS activo.
- Los CPTs existen y tienen `show_in_rest=true`.
- ACF esta activo.
- Los grupos ACF estan asociados al CPT correcto.
- El usuario del cliente tiene rol `Editor`.
- XML-RPC esta deshabilitado si no se necesita.
- Login tiene 2FA o rate limiting.
- CORS permite solo el dominio del frontend.

## Carga de contenido

- Articulos migrados.
- Publicaciones migradas.
- Podcasts migrados.
- Multimedia migrada.
- Resenas migradas.
- Slugs comparados contra `docs/wordpress/content-inventory.json`.

## Validacion tecnica

- `VITE_CMS=wordpress`.
- `VITE_WORDPRESS_API_URL` apunta a `/wp-json/wp/v2`.
- `pnpm test` pasa.
- `pnpm build` pasa.
- `/articulos` carga datos WordPress.
- `/articulos/:slug` carga datos WordPress.
- `/publicaciones` carga datos WordPress.
- `/publicaciones/:slug` carga datos WordPress.
- `/podcasts` carga datos WordPress.
- `/multimedia` carga datos WordPress.
- `/resenas` carga datos WordPress.

## Validacion editorial

- Un borrador no aparece en el frontend.
- Una publicacion programada no aparece antes de fecha.
- Una publicacion publicada aparece en el frontend.
- Una imagen destacada se carga desde WordPress Media Library.
- El cliente puede editar y publicar sin tocar el repositorio.

## Corte

- Variables de entorno configuradas en hosting frontend.
- Build publicado.
- Cache purgada.
- Smoke test ejecutado.
- Cliente valida una publicacion real.

## Rollback

- Cambiar `VITE_CMS` a `mdx`.
- Ejecutar build.
- Publicar frontend.
- Mantener WordPress sin borrar contenido.
```

- [ ] **Step 2: Commit**

```powershell
git add docs/wordpress/migration-checklist.md
git commit -m "docs: agregar checklist de corte WordPress"
```

---

### Task 12: Final Verification

**Files:**
- Verify all files changed in prior tasks.

- [ ] **Step 1: Run tests**

Run:

```powershell
pnpm test
```

Expected:

```text
PASS
```

- [ ] **Step 2: Run production build with current fallback source**

Run:

```powershell
pnpm build
```

Expected:

```text
vite v
✓ built
```

- [ ] **Step 3: Run production build configured for WordPress**

Run:

```powershell
$env:VITE_CMS='wordpress'; $env:VITE_WORDPRESS_API_URL='https://cms.example.com/wp-json/wp/v2'; pnpm build
```

Expected:

```text
vite v
✓ built
```

- [ ] **Step 4: Review final diff**

Run:

```powershell
git status --short
```

Expected:

```text
```

No output means all planned work has been committed.

- [ ] **Step 5: If there are uncommitted build artifacts, inspect before deciding**

Run:

```powershell
git diff -- dist/index.html
```

Expected:

```text
```

If `dist/index.html` changed only because `pnpm build` regenerated it, either commit it if this repo intentionally tracks `dist`, or leave it out if generated artifacts are not part of source control. Do not overwrite unrelated user changes.

