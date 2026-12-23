import { realpathSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { SITEMAP_REFRESH_CRON } from './layers/sitemap/shared/schedule'

const MOST_READ_REFRESH_CRON = '0 * * * *' as const
const SITE_TITLE = 'Edupatra'
const SITE_DESCRIPTION = 'Edupatra का ताजा शिक्षा समाचार, लेख र सूचना'
const R2_PUBLIC_URL =
  process.env.NUXT_R2_PUBLIC_URL ||
  process.env.NUXT_PUBLIC_R2_PUBLIC_URL ||
  process.env.NUXT_S3_PUBLIC_URL ||
  'https://media.edupatra.com/'

// Bare package name fails under pnpm ("Cannot extend config from …"). Extend the
// installed path; realpathSync so layer ~/ aliases match the files Vite loads.
const authLayer = realpathSync(resolve(dirname(fileURLToPath(import.meta.url)), 'node_modules/nuxt-better-auth-layer'))

export default defineNuxtConfig({
  extends: [
    authLayer,
    ['github:awecode/autoadmin', { install: true }],
  ],

  modules: [
    '@nuxt/eslint',
    '@nuxt/image',
    '@nuxt/fonts',
    'nuxt-og-image',
    'nuxt-gtag',
  ],
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],

  app: {
    head: {
      htmlAttrs: {
        lang: 'ne',
      },
      charset: 'utf-8',
      viewport: 'width=device-width, initial-scale=1, viewport-fit=cover',
      title: SITE_TITLE,
      titleTemplate: '%s | ' + SITE_TITLE,
      meta: [
        { name: 'description', content: SITE_DESCRIPTION },
        { property: 'og:site_name', content: SITE_TITLE },
        { property: 'og:type', content: 'website' },
        { property: 'og:title', content: SITE_TITLE },
        { property: 'og:description', content: SITE_DESCRIPTION },
        { name: 'twitter:card', content: 'summary_large_image' },
      ],
    },
  },

  // Google Analytics 4
  gtag: {
    id: 'G-3QMXK04SC7',
  },

  colorMode: {
    classSuffix: '',
    preference: 'light',
  },

  runtimeConfig: {
    DATABASE_URL: '',
    databaseUrl: '',
    auth: {
      // Public news site: pages are public unless marked auth: true.
      // Keep CMS APIs behind a session (same as the old vendored layer defaults).
      authenticatedOnlyApiRoutes: '/api/autoadmin',
      adminOnlyApiRoutes: '/api/autoadmin',
    },
    public: {
      googleCseId: process.env.NUXT_PUBLIC_GOOGLE_CSE_ID ?? '',
      r2PublicUrl: R2_PUBLIC_URL,
      // Host that renders and caches the generated title cards (same as the image provider below).
      imageResizeUrl: process.env.NUXT_PUBLIC_IMAGE_RESIZE_URL || 'https://edupatra.com',
      auth: {
        authRequiredByDefault: false,
        redirectGuestTo: '/login',
      },
      autoadmin: {
        title: 'Edupatra',
        jsonadmin: {
          // Ads is already in sidebar topItems; hide the generic Configuration link.
          injectSidebar: false,
        },
      },
    },
  },
  compatibilityDate: '2025-07-15',

  vite: {
    plugins: [tailwindcss()],
    // autoadmin nests unpatched @internationalized/date@3.12 (no NepaliCalendar).
    // Pin the client to our patched 3.8.1 so NepaliCalendar resolves.
    resolve: {
      alias: {
        '@internationalized/date': fileURLToPath(
          new URL('./node_modules/@internationalized/date', import.meta.url),
        ),
      },
      dedupe: ['@internationalized/date'],
    },
    optimizeDeps: {
      include: [
        '@internationalized/date',
        'better-auth/client',
        'better-auth/client/plugins',
        'better-auth/cookies',
      ],
    },
  },

  nitro: {
    experimental: {
      tasks: true,
    },
    cloudflare: {
      deployConfig: true,
      wrangler: {
        triggers: {
          crons: [MOST_READ_REFRESH_CRON, SITEMAP_REFRESH_CRON],
        },
      },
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
      const adsList = pages.find((page) => page.name === 'jsonadmin-array-list')
      if (adsList) {
        adsList.file = fileURLToPath(
          new URL(
            './layers/base/app/json-admin/array-list.vue',
            import.meta.url,
          ),
        )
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

  fonts: {
    families: [
      {
        name: 'Noto Sans Devanagari',
        provider: 'google',
        weights: [400],
        subsets: ['devanagari', 'latin'],
        global: true,
        // Used only by the OG renderer, never by page CSS — skip the page preload.
        preload: false,
      },
    ],
  },

  // Route images through Cloudflare Image Transformations on the edupatra.com zone, e.g.
  //   https://edupatra.com/cdn-cgi/image/w=300,h=400,fit=cover/<source>
  // Enable Images > Transformations (and "Resize Image from Any Origin" for the
  // media.* origin) in the Cloudflare dashboard for this to work.
  image: {
    provider: 'cloudflare',
    cloudflare: {
      baseURL:
        process.env.NUXT_PUBLIC_IMAGE_RESIZE_URL || 'https://edupatra.com',
    },
  },

  ogImage: {
    defaults: {
      width: 1200,
      height: 628,
    },
    security: {
      // Article titles are already public and the endpoint stays behind Cloudflare;
      // skip URL signing so no NUXT_APP_SECRET is required.
      secret: false,
    },
    // Download both latin and devanagari (Nepali) subsets at build time so the
    // Takumi renderer has the Noto Sans Devanagari glyphs available.
    fontSubsets: ['latin', 'devanagari'],
  },
})
