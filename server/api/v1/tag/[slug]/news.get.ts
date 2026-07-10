import { handleV1TagNews } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async (event) => {
  return await handleV1TagNews(getRouterParam(event, 'slug')!, event)
})
