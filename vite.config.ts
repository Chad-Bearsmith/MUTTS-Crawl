import { defineConfig } from 'vite'

// The launcher and manifest stay in source for the later playable release.
export default defineConfig({ base: '/MUTTS-Crawl/', publicDir: false })
