import { handleV1Index } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async () => {
  return await handleV1Index()
})
