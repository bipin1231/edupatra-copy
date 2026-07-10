import { handleV1Shell } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async () => {
  return await handleV1Shell()
})
