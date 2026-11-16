import { readFileSync } from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

interface VercelHeaderRule {
  source: string
  headers: Array<{ key: string; value: string }>
}

/**
 * Security headers are declared once, in vercel.json (production). They are
 * re-applied to `vite preview` so the Content-Security-Policy is exercised
 * locally against the production build before every deploy.
 * They are not applied to `vite dev`: its hot-reload client injects inline
 * styles and scripts that a strict CSP would block.
 */
function readProductionHeaders(): Record<string, string> {
  const config = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as {
    headers: VercelHeaderRule[]
  }
  const catchAll = config.headers.find((rule) => rule.source === '/(.*)')
  if (!catchAll) throw new Error('vercel.json must declare a "/(.*)" header rule')
  // HSTS and upgrade-insecure-requests only make sense over HTTPS.
  return Object.fromEntries(
    catchAll.headers
      .filter(({ key }) => key !== 'Strict-Transport-Security')
      .map(({ key, value }) => [key, value.replace('; upgrade-insecure-requests', '')]),
  )
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  build: {
    // Keep every asset a separate file so the CSP never needs data: fonts or inline code.
    assetsInlineLimit: 0,
  },
  server: { port: 5174, strictPort: true },
  preview: { port: 4174, strictPort: true, headers: readProductionHeaders() },
})
