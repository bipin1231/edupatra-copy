import { handleV1CategoryNews } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async (event) => {
  return await handleV1CategoryNews(getRouterParam(event, 'slug')!, event)
})
