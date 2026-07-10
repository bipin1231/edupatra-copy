import { handleV1CartoonMobileList } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async () => {
  return await handleV1CartoonMobileList()
})
