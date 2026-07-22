import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  modules: ['@nuxt/eslint', '@nuxt/image', '@nuxtjs/seo'],
  devtools: { enabled: false },
  css: ['./app/assets/css/main.css'],

  site: {
    url: process.env.NUXT_PUBLIC_BASE_URL || 'https://edupatra.com',
    name: 'Edupatra',
    description: 'Edupatra का ताजा शिक्षा समाचार, लेख र सूचना',
    defaultLocale: 'ne',
  },

  colorMode: {
    classSuffix: '',
    preference: 'light',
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
    // Keep admin out of sitemap.xml and block search indexing
    '/admin/**': { robots: false },
    '/_autoadmin/**': { robots: false },
    '/_jsonadmin/**': { robots: false },
    '/login': { robots: false },
  },

  sitemap: {
    sources: ['/api/__sitemap__/urls'],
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
