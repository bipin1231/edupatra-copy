import { handleV1AuthorDetail } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async (event) => {
  return await handleV1AuthorDetail(getRouterParam(event, 'slug')!, event)
})
