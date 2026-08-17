import { fetchHomepageArticles } from '../utils/homepageArticlesData'

export default defineEventHandler(async () => {
  return fetchHomepageArticles()
})
