import { searchArticlesQuery } from '~~/server/services/article/articleQueries'
import { toModernArticleListItem } from '~~/server/services/article/articleSerializers'

export default defineEventHandler(async (event) => {
  const queryParams = getQuery(event)
  const searchTerm = queryParams.q as string

  if (!searchTerm || typeof searchTerm !== 'string') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Search query parameter "q" is required',
    })
  }

  const db = useDb()
  const query = searchArticlesQuery(db, searchTerm)
  const paginated = await paginateResults(query, event)
  return {
    ...paginated,
    results: paginated.results.map(toModernArticleListItem),
  }
})
