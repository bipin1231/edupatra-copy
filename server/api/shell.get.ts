import { getTrendingTags } from '~~/server/services/site/trendingTags'

export default defineEventHandler(async () => {
  const trending = await getTrendingTags(useDb())
  return { trending }
})
