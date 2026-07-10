import { handleV1NoticeOrganization } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async (event) => {
  return await handleV1NoticeOrganization(getRouterParam(event, 'slug')!, event)
})
