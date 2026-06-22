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
