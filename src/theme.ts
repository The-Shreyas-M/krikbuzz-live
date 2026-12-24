// The cricket look: Astryx's neutral theme with turf-green colours. Charts and the board use these too.
import { defineTheme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral'

export const cricketTheme = defineTheme({
  name: 'krikbuzz',
  extends: neutralTheme,
  tokens: {
    // [light, dark]
    '--color-accent': ['#0f6b45', '#5cc693'],
    '--color-on-accent': ['#ffffff', '#06150e'],
    '--color-background-body': ['#e9f0e9', '#0a1410'],
    '--color-background-card': ['#ffffff', '#12201a'],
    '--color-background-surface': ['#ffffff', '#12201a'],
  },
})
