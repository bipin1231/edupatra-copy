import { handleV1NoticeTagNotices } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async (event) => {
  return await handleV1NoticeTagNotices(getRouterParam(event, 'slug')!, event)
})
