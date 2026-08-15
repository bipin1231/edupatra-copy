import { desc, eq, sql } from 'drizzle-orm'
import { articles, articlesToCategories, categories } from '~~/server/db/schema'
import { resolvePaginatedImageFields } from '#layers/base/server/utils/imageUrl'
import { buildEntityListCacheTags, setCachedResponseHeaders } from '#layers/article/server/utils/cacheTags'

export default defineEventHandler(async (event) => {
  const db = useDb()
  const queryParams = getQuery(event)
  const archivedOnly = String(queryParams.archived ?? '').toLowerCase() === 'true'

  const categoriesSubquery = db
    .select({
      name: categories.name,
      slug: categories.slug,
      order: categories.order,
      isArchived: categories.isArchived,
      articleCount: sql<number>`COUNT(DISTINCT CASE WHEN ${articles.published} = true THEN ${articlesToCategories.articleId} ELSE NULL END)`.as('articleCount'),
      latestArticleAt: sql<string>`MAX(CASE WHEN ${articles.published} = true THEN ${articles.publishedAt} ELSE NULL END)`.as('latestArticleAt'),
    })
    .from(categories)
    .leftJoin(articlesToCategories, eq(categories.id, articlesToCategories.categoryId))
    .leftJoin(articles, eq(articlesToCategories.articleId, articles.id))
    .groupBy(categories.id, categories.name, categories.slug, categories.order, categories.description, categories.image, categories.isArchived)

  const subAlias = categoriesSubquery.as('c')
  const query = db
    .select({
      name: subAlias.name,
      slug: subAlias.slug,
      order: subAlias.order,
      isArchived: subAlias.isArchived,
      articleCount: subAlias.articleCount,
      latestArticleAt: subAlias.latestArticleAt,
    })
    .from(subAlias)
    .where(eq(subAlias.isArchived, archivedOnly))
    .orderBy(desc(subAlias.articleCount))

  setCachedResponseHeaders(event, buildEntityListCacheTags('category'))

  return resolvePaginatedImageFields(await paginateResults(query, event), ['image'])
})
