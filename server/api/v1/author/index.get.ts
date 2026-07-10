import { handleV1AuthorList } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async () => {
  return await handleV1AuthorList()
})
