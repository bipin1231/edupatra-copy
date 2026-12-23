import type { H3Event } from 'h3'
import { getCategoryIdsBySlugWithDescendants } from '#layers/base/server/utils/categoryTree'
import { articles, articlesToCategories } from '~~/server/db/schema'
import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { articleCardImageSql } from '#layers/article/server/utils/articleCardImage'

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
    featureImage: articleCardImageSql(),
    publishedAt: articles.publishedAt,
    byline: articles.byline,
    hasFeaturedContent: sql<boolean>`nullif(btrim(${articles.featureContent}), '') is not null`.as('hasFeaturedContent'),
  })
    .from(articles)
    // Semi-join: an article tagged with both the parent and a subcategory must appear once.
    .where(and(
      eq(articles.published, true),
      inArray(articles.id, db
        .select({ articleId: articlesToCategories.articleId })
        .from(articlesToCategories)
        .where(inArray(articlesToCategories.categoryId, categoryData.ids))),
    ))
    .orderBy(desc(articles.publishedAt), desc(articles.id))

  return {
    id: categoryData.category.id,
    name: categoryData.category.name,
    slug: categoryData.category.slug,
    description: categoryData.category.description,
    image: categoryData.category.image,
    articles: await paginateResults(query, event),
  }
}
