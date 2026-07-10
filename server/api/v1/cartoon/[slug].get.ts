import { handleV1CartoonDetail } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async (event) => {
  return await handleV1CartoonDetail(getRouterParam(event, 'slug')!)
})
