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
    },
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
  compatibilityDate: '2025-07-15',

  vite: {
    plugins: [tailwindcss()],
  },

  eslint: {
    config: {
      stylistic: {
        quotes: 'single',
        semi: false,
      },
    },
  },

  // image: {
  //   cloudflare: {
  //     baseURL: process.env.NUXT_PUBLIC_BASE_URL,
  //   },
  // },
})
