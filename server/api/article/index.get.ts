import { getPublishedArticlesQuery } from '~~/server/services/article/articleQueries'
import { toModernArticleListItem } from '~~/server/services/article/articleSerializers'

export default defineEventHandler(async (event) => {
  const db = useDb()
  const query = getPublishedArticlesQuery(db)
  const paginated = await paginateResults(query, event)
  return {
    ...paginated,
    results: paginated.results.map(toModernArticleListItem),
  }
})
