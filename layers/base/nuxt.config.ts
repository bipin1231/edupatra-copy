import { fileURLToPath } from 'node:url'

export default defineNuxtConfig({
  $meta: {
    name: 'base',
  },
  alias: {
    '#layers/base': fileURLToPath(new URL('.', import.meta.url)),
  },
})

