import { getTrendingTags } from '#layers/article/server/services/homepageIndex'

export default defineEventHandler(async () => {
  return await getTrendingTags(useDb())
})
