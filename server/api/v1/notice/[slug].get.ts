import { handleV1NoticeDetail } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async (event) => {
  return await handleV1NoticeDetail(getRouterParam(event, 'slug')!)
})
