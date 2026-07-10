import { handleV1CartoonList } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async () => {
  return await handleV1CartoonList()
})
