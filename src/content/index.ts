import { MdxAdapter } from './adapters/mdx'
import { WordPressAdapter } from './adapters/wordpress'
import type { ContentRepository } from './repository'

function createRepository(): ContentRepository {
  if (import.meta.env.VITE_CMS === 'wordpress') {
    return new WordPressAdapter()
  }

  return new MdxAdapter()
}

export const repository: ContentRepository = createRepository()

export type { ContentRepository }
