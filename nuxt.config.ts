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

  // Route images through Cloudflare Image Transformations on the edupatra.com zone, e.g.
  //   https://edupatra.com/cdn-cgi/image/w=300,h=400,fit=cover/<source>
  // Enable Images > Transformations (and "Resize Image from Any Origin" for the
  // media.* origin) in the Cloudflare dashboard for this to work.
  image: {
    provider: 'cloudflare',
    cloudflare: {
      baseURL: process.env.NUXT_PUBLIC_IMAGE_RESIZE_URL || 'https://edupatra.com',
    },
  },
})
