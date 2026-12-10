import react from '@vitejs/plugin-react'
import path from 'node:path'
import fs from 'node:fs'
import { execSync } from 'node:child_process'
import { defineConfig } from 'vite'
import zlib from 'node:zlib'

const pkg = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, 'package.json'), 'utf8'))
const gitSha = (() => {
  try { return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return '' }
})()
const builtAt = new Date().toISOString()
const build = process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 7) || gitSha || builtAt.replace(/\D/g, '').slice(0, 12)
const versionInfo = { version: pkg.version, build, builtAt }

const versionFile = () => ({
  name: 'dot-version-file',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(versionInfo) })
  },
})

// 28.0.0 · έτοιμα .gz για JS/CSS/SVG/JSON (ο server τα στέλνει σε όποια συσκευή δέχεται gzip)
const gzipAssets = () => ({
  name: 'dot-gzip-assets',
  apply: 'build',
  closeBundle() {
    const dir = path.resolve(import.meta.dirname, 'dist', 'assets')
    if (!fs.existsSync(dir)) return
    for (const f of fs.readdirSync(dir)) {
      if (!/\.(js|css|svg|json)$/.test(f)) continue
      const src = fs.readFileSync(path.join(dir, f))
      if (src.length < 1024) continue
      fs.writeFileSync(path.join(dir, `${f}.gz`), zlib.gzipSync(src, { level: 9 }))
    }
  },
})

export default defineConfig({
  plugins: [react(), versionFile(), gzipAssets()],
  define: {
    __APP_VERSION__: JSON.stringify(versionInfo.version),
    __APP_BUILD__: JSON.stringify(versionInfo.build),
    __APP_BUILT_AT__: JSON.stringify(versionInfo.builtAt),
  },
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  // 29.5.1 · Οι βιβλιοθήκες (React κ.λπ.) σε δικό τους αρχείο: δεν αλλάζουν από έκδοση σε έκδοση,
  // άρα TV/Tablet/κινητά τις κρατούν στη μνήμη και μετά από κάθε ανέβασμα κατεβάζουν μόνο τον κώδικα του παιχνιδιού.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|@tanstack)[\\/]/ },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3000', '/media': 'http://localhost:3000' },
  },
})
