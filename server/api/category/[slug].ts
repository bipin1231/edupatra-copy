import { getCategoryIdsBySlugWithDescendants } from '#layers/base/server/utils/categoryTree'
import { getArticlesByCategoryIdsQuery } from '#layers/article/server/services/articleQueries'
import { toCategoryV1, toModernArticleListItem } from '#layers/article/server/services/articleSerializers'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: 'Slug is required' })
  }

  const db = useDb()
  const categoryData = await getCategoryIdsBySlugWithDescendants(db, slug)
  if (!categoryData) {
    throw createError({ statusCode: 404, statusMessage: 'Category not found' })
  }

  const query = getArticlesByCategoryIdsQuery(db, categoryData.ids)
  const articlesResult = await paginateResults(query, event)

  return {
    ...toCategoryV1(categoryData.category),
    articles: {
      ...articlesResult,
      results: articlesResult.results.map(toModernArticleListItem),
    },
  }
})
