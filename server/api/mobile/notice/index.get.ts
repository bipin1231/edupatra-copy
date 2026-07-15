import { getPublishedNoticesQuery } from '~~/server/services/notice/noticeQueries'
import { toModernNoticeListItem } from '~~/server/services/notice/noticeSerializers'

export default defineEventHandler(async (event) => {
  const db = useDb()
  const paginated = await paginateResults(getPublishedNoticesQuery(db), event)
  return {
    ...paginated,
    results: paginated.results.map(toModernNoticeListItem),
  }
})
