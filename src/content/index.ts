import { MdxAdapter } from './adapters/mdx'
import { SanityAdapter } from './adapters/sanity'
import type { ContentRepository } from './repository'

export const repository: ContentRepository =
  import.meta.env.VITE_CMS === 'sanity'
    ? new SanityAdapter()
    : new MdxAdapter()

export type { ContentRepository }
