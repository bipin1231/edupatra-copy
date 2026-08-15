import { fileURLToPath } from 'node:url'

export default defineNuxtConfig({
  $meta: {
    name: 'article',
  },
  alias: {
    '#layers/article': fileURLToPath(new URL('.', import.meta.url)),
  },
  $production: {
    nitro: {
      scheduledTasks: {
        '0 * * * *': ['most-read:refresh'],
      },
    },
  },
  runtimeConfig: {
    googleAnalyticsPropertyId: process.env.NUXT_GOOGLE_ANALYTICS_PROPERTY_ID ?? '',
    googleAnalyticsCredentialsJson: process.env.NUXT_GOOGLE_ANALYTICS_CREDENTIALS_JSON ?? '',
  },
})
