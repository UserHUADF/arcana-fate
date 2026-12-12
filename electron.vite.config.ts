import { randomBytes } from 'node:crypto'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

const nonce = randomBytes(18).toString('base64')

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    html: { cspNonce: process.env.NODE_ENV === 'production' ? undefined : nonce },
    plugins: [
      react(),
      {
        name: 'local-react-refresh',
        apply: 'serve',
        transformIndexHtml: html => html.replace("script-src 'self'", `script-src 'self' 'nonce-${nonce}'`)
      }
    ]
  }
})
