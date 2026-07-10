import { getTrendingTags } from '#layers/article/server/services/homepageIndex'
import { getActiveAdsBySlot } from '#layers/site/server/services/adQueries'

export default defineEventHandler(async () => {
  const db = useDb()
  const [trending, bfs] = await Promise.all([
    getTrendingTags(db),
    getActiveAdsBySlot(db),
  ])
  return { trending, bfs }
})
