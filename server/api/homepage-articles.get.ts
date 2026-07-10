import { getHomepageArticles } from '#layers/article/server/services/articleQueries'

export default defineEventHandler(async () => {
  const db = useDb()
  return await getHomepageArticles(db)
})
