import { getPublishedArticlesQuery } from '#layers/article/server/services/articleQueries'
import { toModernArticleListItem } from '#layers/article/server/services/articleSerializers'

export default defineEventHandler(async (event) => {
  const db = useDb()
  const query = getPublishedArticlesQuery(db)
  const paginated = await paginateResults(query, event)
  return {
    ...paginated,
    results: paginated.results.map(toModernArticleListItem),
  }
})
