import { handleV1NewsSearch } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async (event) => {
  return await handleV1NewsSearch(event)
})
