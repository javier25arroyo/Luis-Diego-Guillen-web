import { RouterProvider } from 'react-router-dom'
import { router } from './router'
import { ContentContext } from './hooks/useContent'
import { ThemeContext, TWEAK_DEFAULTS, useTweakState } from './hooks/useTheme'
import { repository } from './content'
import { SiteContentProvider } from './hooks/useSiteContent'

function ThemedApp() {
  const [tweaks, setTweak] = useTweakState(TWEAK_DEFAULTS)
  return (
    <ThemeContext.Provider value={{ tweaks, setTweak }}>
      <RouterProvider router={router} />
    </ThemeContext.Provider>
  )
}

export function App() {
  return (
    <ContentContext.Provider value={repository}>
      <SiteContentProvider>
        <ThemedApp />
      </SiteContentProvider>
    </ContentContext.Provider>
  )
}
