import { getTrendingTags } from '~~/server/services/article/homepageIndex'
import { getActiveAdsBySlot } from '~~/server/services/site/adQueries'

export default defineEventHandler(async () => {
  const db = useDb()
  const [trending, bfs] = await Promise.all([
    getTrendingTags(db),
    getActiveAdsBySlot(db),
  ])
  return { trending, bfs }
})
