import { fetchHomepageArticles } from '#layers/article/server/utils/homepageArticlesData'

export default defineEventHandler(async () => {
  return fetchHomepageArticles()
})
