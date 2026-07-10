import { getTrendingTags } from '~~/server/services/article/homepageIndex'

export default defineEventHandler(async () => {
  return await getTrendingTags(useDb())
})
