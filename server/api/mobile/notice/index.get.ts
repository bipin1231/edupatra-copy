import { getPublishedNoticesQuery } from '~~/server/services/notice/noticeQueries'
import { buildCdnImageUrl } from '#layers/base/server/utils/imageUrl'
import { adToBsStr } from '#layers/base/server/utils/nepdate'
import { buildNoticeListCacheTags, setCachedResponseHeaders } from '#layers/article/server/utils/cacheTags'

export default defineEventHandler(async (event) => {
  const db = useDb()
  const paginated = await paginateResults(getPublishedNoticesQuery(db), event)

  setCachedResponseHeaders(event, buildNoticeListCacheTags())

  return {
    ...paginated,
    results: paginated.results.map((notice) => {
      const publishedAt = notice.createdAt
      return {
        title: notice.title,
        slug: notice.slug,
        excerpt: notice.content ? notice.content.slice(0, 200) : '',
        thumbnail: buildCdnImageUrl(notice.thumbnail, 'snippet'),
        publishedAt,
        bsDate: notice.bsDate || adToBsStr(publishedAt),
        organization: notice.organizationSlug && notice.organizationName
          ? { slug: notice.organizationSlug, name: notice.organizationName }
          : undefined,
      }
    }),
  }
})
