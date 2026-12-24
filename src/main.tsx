import { createRoot } from 'react-dom/client'
import { Theme } from '@astryxdesign/core/theme'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import '@astryxdesign/theme-neutral/fonts.css'
import '@astryxdesign/core/reset.css'
import '@astryxdesign/core/astryx.css'
import './styles.css'
import { App } from './App'
import { cricketTheme } from './theme'

createRoot(document.getElementById('root')!).render(
  <Theme theme={cricketTheme} mode="system">
    <App />
  </Theme>,
)

// Makes the app installable and lets it open offline (public/sw.js). Not in the Vite dev server.
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js')
