import { createContext, useContext, useEffect, useState } from 'react'
import { DEFAULT_SITE_CONTENT, type SiteContent } from '../content/site-content'
import { useContent } from './useContent'

const SiteContentContext = createContext<SiteContent>(DEFAULT_SITE_CONTENT)

export function SiteContentProvider({ children }: { children: React.ReactNode }) {
  const repo = useContent()
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT)

  useEffect(() => {
    let active = true

    repo.getSiteContent().then((next) => {
      if (active) setContent(next)
    })

    return () => {
      active = false
    }
  }, [repo])

  return <SiteContentContext.Provider value={content}>{children}</SiteContentContext.Provider>
}

export function useSiteContent(): SiteContent {
  return useContext(SiteContentContext)
}
