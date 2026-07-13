export default defineNuxtConfig({
  $meta: {
    name: 'article',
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
