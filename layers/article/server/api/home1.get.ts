import { fetchHomepageArticles } from '../utils/homepageArticlesData'

/** Previous homepage: featured + sidebar (2) + bottom grid (6). */
const LATEST_ARTICLES_COUNT = 9

export default defineEventHandler(async () => {
  return fetchHomepageArticles(LATEST_ARTICLES_COUNT)
})
