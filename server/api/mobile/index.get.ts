import { fetchHomepageArticles } from '#layers/article/server/utils/homepageArticlesData'
import { getLatestNotices } from '~~/server/services/notice/noticeQueries'
import { toModernNoticeListItem } from '~~/server/services/notice/noticeSerializers'

const MOBILE_HOME_NOTICE_COUNT = 4

export default defineEventHandler(async () => {
  const db = useDb()
  const [homepage, latestNotices] = await Promise.all([
    fetchHomepageArticles(),
    getLatestNotices(db, MOBILE_HOME_NOTICE_COUNT),
  ])

  return {
    ...homepage,
    notices: latestNotices.map(toModernNoticeListItem),
  }
})
