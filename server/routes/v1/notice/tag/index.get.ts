import { handleV1NoticeTagList } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async () => {
  return await handleV1NoticeTagList()
})
