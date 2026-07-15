import { getNoticeBySlug, getNoticeRelations } from '~~/server/services/notice/noticeQueries'
import { toModernNoticeDetail } from '~~/server/services/notice/noticeSerializers'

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
  return toModernNoticeDetail(notice, related)
})
