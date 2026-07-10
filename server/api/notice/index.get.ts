import { getPublishedNoticesQuery } from '#layers/notice/server/services/noticeQueries'
import { toModernNoticeListItem } from '#layers/notice/server/services/noticeSerializers'

export default defineEventHandler(async (event) => {
  const db = useDb()
  const paginated = await paginateResults(getPublishedNoticesQuery(db), event)
  return {
    ...paginated,
    results: paginated.results.map(toModernNoticeListItem),
  }
})
