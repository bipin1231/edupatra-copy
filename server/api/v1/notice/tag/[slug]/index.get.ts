import { handleV1NoticeTagDetail } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async (event) => {
  return await handleV1NoticeTagDetail(getRouterParam(event, 'slug')!, event)
})
