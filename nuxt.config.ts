import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  modules: ['@nuxt/eslint', '@nuxt/image'],
  devtools: { enabled: false },
  css: ['./app/assets/css/main.css'],

  colorMode: {
    classSuffix: '',
    preference: 'system',
    fallback: 'dark',
  },

  runtimeConfig: {
    DATABASE_URL: '',
    databaseUrl: '',
    public: {
      googleCseId: process.env.NUXT_PUBLIC_GOOGLE_CSE_ID ?? '',
      autoadmin: {
        title: 'Edupatra',
      },
    },
  },
  compatibilityDate: '2025-07-15',

  routeRules: {
    '/api/mobile/**': {
      cors: true,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },

  hooks: {
    'pages:extend'(pages) {
      for (const page of pages) {
        if (!page.path?.startsWith('/admin')) {
          continue
        }
        page.meta ||= {}
        page.meta.layout = 'admin'
        const existingMiddleware = page.meta.middleware
        const middlewareList = Array.isArray(existingMiddleware)
          ? [...existingMiddleware]
          : existingMiddleware
            ? [existingMiddleware]
            : []
        if (!middlewareList.includes('admin')) {
          middlewareList.push('admin')
        }
        page.meta.middleware = middlewareList
      }
    },
  },

  eslint: {
    config: {
      stylistic: {
        quotes: 'single',
        semi: false,
      },
    },
  },

  // Absolute media URLs from the API must not go through Cloudflare Image Resizing
  // (that wraps as {baseURL}/cdn-cgi/image/.../https://media.../path).
  // Nuxt Image v2 pass-through provider.
  image: {
    provider: 'none',
    // cloudflare: {
    //   baseURL: process.env.NUXT_R2_PUBLIC_URL
    //     || process.env.NUXT_S3_PUBLIC_URL
    //     || process.env.NUXT_S3_MEDIA_URL
    //     || process.env.NUXT_PUBLIC_BASE_URL,
    // },
  },
})
