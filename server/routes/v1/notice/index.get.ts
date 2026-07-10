import { handleV1NoticeList } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async (event) => {
  return await handleV1NoticeList(event)
})
