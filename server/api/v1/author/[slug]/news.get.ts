import { handleV1AuthorNews } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async (event) => {
  return await handleV1AuthorNews(getRouterParam(event, 'slug')!, event)
})
