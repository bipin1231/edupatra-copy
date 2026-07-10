import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '#layers/base/server/utils/nepdate': fileURLToPath(new URL('./layers/base/server/utils/nepdate.ts', import.meta.url)),
      '#layers/base/server/utils/imageUrl': fileURLToPath(new URL('./layers/base/server/utils/imageUrl.ts', import.meta.url)),
      '#layers/base/server/utils/excerpt': fileURLToPath(new URL('./layers/base/server/utils/excerpt.ts', import.meta.url)),
      '~~/server/services/article/articleSerializers': fileURLToPath(new URL('./server/services/article/articleSerializers.ts', import.meta.url)),
      '~~/server/db/schema': fileURLToPath(new URL('./server/db/schema.ts', import.meta.url)),
    },
  },
})
