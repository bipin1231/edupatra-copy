import { handleV1NewsDetail } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async (event) => {
  return await handleV1NewsDetail(getRouterParam(event, 'slug')!)
})
