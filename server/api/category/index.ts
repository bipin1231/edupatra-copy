import { articles, articlesToCategories, categories } from '~~/server/db/schema'
import { desc, eq, sql } from 'drizzle-orm'

export default defineEventHandler(async () => {
  const db = useDb()

  const categoriesResult = await db.select({
    name: categories.name,
    slug: categories.slug,
    description: categories.description,
    image: categories.image,
    articleCount: sql<number>`COUNT(DISTINCT CASE WHEN ${articles.published} = true THEN ${articlesToCategories.articleId} ELSE NULL END)`.as('articleCount'),
  })
    .from(categories)
    .leftJoin(articlesToCategories, eq(categories.id, articlesToCategories.categoryId))
    .leftJoin(articles, eq(articlesToCategories.articleId, articles.id))
    .groupBy(categories.id, categories.name, categories.slug, categories.description, categories.image)
    .orderBy(desc(sql`"articleCount"`))

  return categoriesResult
})
