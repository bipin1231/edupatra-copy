import { handleV1EdusanjalIndex } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async () => {
  return await handleV1EdusanjalIndex()
})
