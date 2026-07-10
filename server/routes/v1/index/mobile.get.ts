import { handleV1MobileIndex } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async () => {
  return await handleV1MobileIndex()
})
