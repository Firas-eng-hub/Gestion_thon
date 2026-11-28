import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Fond marine du logo BK Food pour les icônes masquables et Apple (au lieu du blanc par défaut).
const navy = { background: '#00233a' }

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: navy },
    apple: { ...minimal2023Preset.apple, resizeOptions: navy },
  },
  images: ['public/favicon.svg'],
})
