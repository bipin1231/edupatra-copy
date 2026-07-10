import { handleV1NewsList } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async (event) => {
  return await handleV1NewsList(event)
})
