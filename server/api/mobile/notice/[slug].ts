import { getNoticeBySlug, getNoticeRelations } from '~~/server/services/notice/noticeQueries'
import { buildCdnImageUrl } from '#layers/base/server/utils/imageUrl'
import { adToBsStr } from '#layers/base/server/utils/nepdate'
import { resolveNoticeUrl } from '#layers/base/server/utils/excerpt'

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
  const publishedAt = notice.createdAt

  return {
    title: notice.title,
    slug: notice.slug,
    content: notice.content,
    bsDate: notice.bsDate || adToBsStr(publishedAt),
    thumbnail: buildCdnImageUrl(notice.thumbnail, 'og'),
    publishedAt,
    organization: related.organization
      ? { slug: related.organization.slug, name: related.organization.name }
      : undefined,
    tags: related.tags,
    url: resolveNoticeUrl(notice.slug),
  }
})
