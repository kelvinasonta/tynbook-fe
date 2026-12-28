import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const apiTarget = process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8000'
const devEntry = (process.env.VITE_ENTRY || '').trim().toLowerCase()

function splitEntryDevPlugin(entry: string): Plugin | null {
  if (entry !== 'public' && entry !== 'app') {
    return null
  }
  const htmlFile = entry === 'public' ? '/public.html' : '/app.html'

  return {
    name: `tynbook-dev-entry-${entry}`,
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = req.url || '/'
        const pathname = rawUrl.split('?')[0]

        if (entry === 'app') {
          res.setHeader('X-Robots-Tag', 'noindex, nofollow')
          if (pathname === '/robots.txt') {
            res.statusCode = 200
            res.setHeader('Content-Type', 'text/plain; charset=UTF-8')
            res.end('User-agent: *\nDisallow: /\n')
            return
          }
        }

        const isInternalOrAsset =
          pathname.startsWith('/api') ||
          pathname.startsWith('/@') ||
          pathname.startsWith('/src/') ||
          pathname.startsWith('/node_modules/') ||
          pathname === '/sitemap.xml' ||
          pathname === '/robots.txt' ||
          /\.[a-zA-Z0-9]+$/.test(pathname)

        if (req.method === 'GET' && !isInternalOrAsset) {
          req.url = htmlFile
        }
        next()
      })
    },
  }
}

const entryPlugin = splitEntryDevPlugin(devEntry)

export default defineConfig({
  plugins: [react(), tailwindcss(), ...(entryPlugin ? [entryPlugin] : [])],
  resolve: {
    alias: {
      '@app': path.resolve(import.meta.dirname, 'src/app'),
      '@shared': path.resolve(import.meta.dirname, 'src/shared'),
      '@modules': path.resolve(import.meta.dirname, 'src/modules'),
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(import.meta.dirname, 'index.html'),
        public: path.resolve(import.meta.dirname, 'public.html'),
        app: path.resolve(import.meta.dirname, 'app.html'),
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    watch: {
      usePolling: process.env.VITE_USE_POLLING === 'true',
      interval: 300,
    },
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
      '/sitemap.xml': {
        target: apiTarget,
        changeOrigin: true,
      },
      '/robots.txt': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
})
