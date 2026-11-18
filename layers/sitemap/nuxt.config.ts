import { fileURLToPath } from 'node:url'
import { SITEMAP_REFRESH_CRON } from './shared/schedule'

export default defineNuxtConfig({
  $meta: {
    name: 'sitemap',
  },
  $production: {
    nitro: {
      scheduledTasks: {
        [SITEMAP_REFRESH_CRON]: ['sitemap:refresh'],
      },
    },
  },
  alias: {
    '#layers/sitemap': fileURLToPath(new URL('.', import.meta.url)),
  },
})
