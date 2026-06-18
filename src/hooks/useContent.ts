import { createContext, useContext } from 'react'
import type { ContentRepository } from '../content/repository'

export const ContentContext = createContext<ContentRepository | null>(null)

export function useContent(): ContentRepository {
  const ctx = useContext(ContentContext)
  if (!ctx) throw new Error('useContent must be used within ContentProvider')
  return ctx
}
