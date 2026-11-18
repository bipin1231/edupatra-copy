import type { H3Event } from 'h3'
import { getCategoryIdsBySlugWithDescendants } from '#layers/base/server/utils/categoryTree'
import { articles, articlesToCategories } from '~~/server/db/schema'
import { and, desc, eq, inArray, sql } from 'drizzle-orm'

export async function fetchCategoryPage(event: H3Event, slug: string) {
  const db = useDb()
  const categoryData = await getCategoryIdsBySlugWithDescendants(db, slug)
  if (!categoryData) {
    return null
  }

  const query = db.select({
    title: articles.title,
    slug: articles.slug,
    excerpt: articles.excerpt,
    featureImage: articles.featureImage,
    publishedAt: articles.publishedAt,
    byline: articles.byline,
    hasFeaturedContent: sql<boolean>`nullif(btrim(${articles.featureContent}), '') is not null`.as('hasFeaturedContent'),
  })
    .from(articles)
    .innerJoin(articlesToCategories, eq(articles.id, articlesToCategories.articleId))
    .where(and(
      eq(articles.published, true),
      inArray(articlesToCategories.categoryId, categoryData.ids),
    ))
    .orderBy(desc(articles.publishedAt))

  return {
    id: categoryData.category.id,
    name: categoryData.category.name,
    slug: categoryData.category.slug,
    description: categoryData.category.description,
    image: categoryData.category.image,
    articles: await paginateResults(query, event),
  }
}
