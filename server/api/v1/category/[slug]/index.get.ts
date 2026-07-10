import { handleV1CategoryDetail } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async (event) => {
  return await handleV1CategoryDetail(getRouterParam(event, 'slug')!, event)
})
