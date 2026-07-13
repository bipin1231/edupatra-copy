import { getTrendingTags } from '~~/server/services/site/trendingTags'

export default defineEventHandler(async () => {
  return await getTrendingTags(useDb())
})
