import { getCategoryIdsBySlugWithDescendants } from '#layers/base/server/utils/categoryTree'
import { buildImageUrl, resolvePaginatedImageFields } from '#layers/base/server/utils/imageUrl'
import { articles, articlesToCategories, categories } from '~~/server/db/schema'
import { and, desc, eq, inArray } from 'drizzle-orm'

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

  const query = db.select({
    title: articles.title,
    slug: articles.slug,
    excerpt: articles.excerpt,
    featureImage: articles.featureImage,
    publishedAt: articles.publishedAt,
  })
    .from(articles)
    .innerJoin(articlesToCategories, eq(articles.id, articlesToCategories.articleId))
    .where(and(
      eq(articles.published, true),
      inArray(articlesToCategories.categoryId, categoryData.ids),
    ))
    .orderBy(desc(articles.publishedAt))

  const articlesResult = resolvePaginatedImageFields(
    await paginateResults(query, event),
    ['featureImage'],
  )

  return {
    name: categoryData.category.name,
    slug: categoryData.category.slug,
    description: categoryData.category.description,
    image: buildImageUrl(categoryData.category.image),
    articles: articlesResult,
  }
})
