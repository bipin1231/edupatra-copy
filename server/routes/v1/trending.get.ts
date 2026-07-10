import { handleV1Trending } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async () => {
  return await handleV1Trending()
})
