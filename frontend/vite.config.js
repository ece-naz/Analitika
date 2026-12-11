import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const API_TARGET = 'http://127.0.0.1:8000'
const proxyRoutes = [
  '/auth',
  '/feed',
  '/comments',
  '/upload',
  '/uploads',
  '/preview',
  '/datasets',
  '/teams',
  '/groups',
  '/events',
  '/trends',
  '/users',
  '/notifications',
]

const proxy = Object.fromEntries(
  proxyRoutes.map((route) => [route, { target: API_TARGET, changeOrigin: true }])
)

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: '../backend/static',
    emptyOutDir: true,
  },
  server: {
    host: true,
    port: 5173,
    proxy,
  },
})
