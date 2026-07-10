import { getNoticeBySlug, getNoticeRelations } from '#layers/notice/server/services/noticeQueries'
import { toNoticeDetail } from '#layers/notice/server/services/noticeSerializers'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: 'Slug is required' })
  }

  const db = useDb()
  const notice = await getNoticeBySlug(db, slug)
  if (!notice) {
    throw createError({ statusCode: 404, statusMessage: 'Notice not found' })
  }

  const related = await getNoticeRelations(db, notice.id)
  return toNoticeDetail(notice, related)
})
