import {
  getArticleBySlug,
  getArticleRelations,
  getRecommendedArticles,
} from '#layers/article/server/services/articleQueries'
import { toModernArticleDetail } from '#layers/article/server/services/articleSerializers'
import { articlesToCategories } from '~~/server/db/schema'
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Slug is required',
    })
  }

  const db = useDb()
  const article = await getArticleBySlug(db, slug)
  if (!article) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Page was not found',
    })
  }

  const related = await getArticleRelations(db, article.id)
  const categoryIds = await db.select({ categoryId: articlesToCategories.categoryId })
    .from(articlesToCategories)
    .where(eq(articlesToCategories.articleId, article.id))
  const recommended = await getRecommendedArticles(
    db,
    article.id,
    categoryIds.map(item => item.categoryId),
  )

  return toModernArticleDetail(article, related)
})
