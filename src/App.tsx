import { RouterProvider } from 'react-router-dom'
import { router } from './router'
import { ContentContext } from './hooks/useContent'
import { ThemeContext, TWEAK_DEFAULTS, useTweakState } from './hooks/useTheme'
import { TweaksPanel, TweakSection, TweakRadio, TweakColor, TweakSelect } from './components/TweaksPanel'
import { repository } from './content'

function ThemedApp() {
  const [tweaks, setTweak] = useTweakState(TWEAK_DEFAULTS)
  return (
    <ThemeContext.Provider value={{ tweaks, setTweak }}>
      <RouterProvider router={router} />
      <TweaksPanel title="Ajustes visuales">
        <TweakSection label="Tono claro" />
        <TweakRadio label="Fondo" value={tweaks.bgTone}
          options={['Bone cálido', 'Blanco puro', 'Gris piedra']}
          onChange={(v) => setTweak('bgTone', v)} />
        <TweakSection label="Tema" />
        <TweakRadio label="Modo" value={tweaks.colorScheme}
          options={['light', 'dark', 'system']}
          onChange={(v) => setTweak('colorScheme', v)} />
        <TweakSection label="Acento" />
        <TweakColor label="Color de acento" value={tweaks.accent}
          options={['#A8623B', '#6E7A5E', '#B5503C', '#1C1A17']}
          onChange={(v) => setTweak('accent', v as typeof tweaks.accent)} />
        <TweakSection label="Tipografía" />
        <TweakSelect label="Fuente de títulos" value={tweaks.displayFont}
          options={['Newsreader', 'Cormorant Garamond', 'Spectral', 'Fraunces']}
          onChange={(v) => setTweak('displayFont', v)} />
        <TweakSection label="Forma" />
        <TweakRadio label="Esquinas" value={tweaks.radius}
          options={['Recto', 'Suave']}
          onChange={(v) => setTweak('radius', v)} />
      </TweaksPanel>
    </ThemeContext.Provider>
  )
}

export function App() {
  return (
    <ContentContext.Provider value={repository}>
      <ThemedApp />
    </ContentContext.Provider>
  )
}
