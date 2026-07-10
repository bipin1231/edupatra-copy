import { getHomepageArticles } from '~~/server/services/article/articleQueries'

export default defineEventHandler(async () => {
  const db = useDb()
  return await getHomepageArticles(db)
})
