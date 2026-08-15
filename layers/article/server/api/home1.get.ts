import { fetchHomepageArticles } from '../utils/homepageArticlesData'
import { buildHomepageCacheTags, setCachedResponseHeaders } from '../utils/cacheTags'

export default defineEventHandler(async (event) => {
  const results = await fetchHomepageArticles()
  setCachedResponseHeaders(event, buildHomepageCacheTags())
  return results
})
