import { defineConfig } from 'vite'

export default defineConfig({
  base: '',
  server: {
    port: 3000,
  },
  build: {
    // three.js's WebGL renderer alone minifies to ~600 kB and has no finer split point.
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'dice-3d', test: /[\\/]node_modules[\\/](three|cannon-es)[\\/]/ },
            { name: 'gsap', test: /[\\/]node_modules[\\/]gsap[\\/]/ },
          ],
        },
      },
    },
  },
})
