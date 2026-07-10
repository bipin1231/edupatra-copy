import { handleV1TagList } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async () => {
  return await handleV1TagList()
})
