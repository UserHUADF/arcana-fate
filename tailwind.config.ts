import type { Config } from 'tailwindcss'
export default {
  content: ['./src/renderer/**/*.{html,tsx,ts}'],
  theme: { extend: { colors: { gold: 'var(--gold)', muted: 'var(--muted)' } } }
} satisfies Config
