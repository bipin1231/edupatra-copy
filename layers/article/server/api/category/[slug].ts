import { articles, articlesToCategories, categories } from '~~/server/db/schema'
import { and, desc, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Slug is required',
    })
  }

  const db = useDb()

  // Get the category with its ID
  const categoryResult = await db.select({
    id: categories.id,
    name: categories.name,
    slug: categories.slug,
    description: categories.description,
    image: categories.image,
  }).from(categories).where(eq(categories.slug, slug)).limit(1)

  if (!categoryResult[0]) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Category not found',
    })
  }

  const category = categoryResult[0]

  const query = db.select({
    title: articles.title,
    slug: articles.slug,
    excerpt: articles.excerpt,
    featureImage: articles.featureImage,
    publishedAt: articles.publishedAt,
  }).from(articles).innerJoin(articlesToCategories, eq(articles.id, articlesToCategories.articleId)).where(and(eq(articlesToCategories.categoryId, category.id), eq(articles.published, true))).orderBy(desc(articles.publishedAt))

  const articlesResult = await paginateResults(query, event)

  return {
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: category.image,
    articles: articlesResult,
  }
})
