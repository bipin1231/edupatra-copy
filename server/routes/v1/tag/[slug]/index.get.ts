import { handleV1TagDetail } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async (event) => {
  return await handleV1TagDetail(getRouterParam(event, 'slug')!, event)
})
