import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({mode}) => ({
  base: mode === 'demo' ? './' : '/',
  plugins: [tailwindcss(), react(), {
    name: 'planner-only',
    transformIndexHtml: {
      order:'pre',
      handler(html) {
        return mode === 'demo' ? html.replace('/src/main.jsx','/src/demo.jsx') : html
      },
    },
  }],

  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false, 
        rewrite: (path) => path.replace(/^\/api/, '') 
      }
    }
  }
}))
