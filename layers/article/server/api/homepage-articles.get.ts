import { fetchHomepageArticles } from '../utils/homepageArticlesData'

const LATEST_ARTICLES_COUNT = 9

export default defineEventHandler(async () => {
  return fetchHomepageArticles(LATEST_ARTICLES_COUNT)
})
