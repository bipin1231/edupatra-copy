import { articles, articlesToAuthors, articlesToCategories, authors, categories } from '~~/server/db/schema'
import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { buildImageUrl, resolvePaginatedImageFields } from '#layers/base/server/utils/imageUrl'
import { buildEntityCacheTags, setCachedResponseHeaders } from '#layers/article/server/utils/cacheTags'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Slug is required',
    })
  }

  const query = getQuery(event)
  const includeChildren = String(query.children ?? '').toLowerCase() === 'true'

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

  let categoryIds = [category.id]
  let childCategoryIds: number[] = []
  let children: { name: string, slug: string, isArchived: boolean }[] = []

  if (includeChildren) {
    children = await db.select({
      name: categories.name,
      slug: categories.slug,
      isArchived: categories.isArchived,
    }).from(categories).where(eq(categories.parentId, category.id)).orderBy(categories.order, categories.id)

    if (children.length > 0) {
      const childIds = await db.select({ id: categories.id }).from(categories).where(eq(categories.parentId, category.id)).orderBy(categories.order, categories.id)
      childCategoryIds = childIds.map(c => c.id)
      categoryIds = [category.id, ...childCategoryIds]
    }
  }

  const childCategoryIdsSql = childCategoryIds.length > 0
    ? sql.join(childCategoryIds.map(id => sql`${id}`), sql`, `)
    : sql`NULL`

  const articleIdsInCategories = db
    .selectDistinct({ id: articlesToCategories.articleId })
    .from(articlesToCategories)
    .where(inArray(articlesToCategories.categoryId, categoryIds))

  /** Linked author names per article (same logic as homepage). */
  const authorLines = db
    .select({
      articleId: articlesToAuthors.articleId,
      authorLine: sql<string>`string_agg(${authors.name}, ', ' ORDER BY ${articlesToAuthors.authorId})`.as('author_line'),
    })
    .from(articlesToAuthors)
    .innerJoin(authors, eq(authors.id, articlesToAuthors.authorId))
    .groupBy(articlesToAuthors.articleId)
    .as('author_lines')

  const articlesQuery = db.select({
    title: articles.title,
    slug: articles.slug,
    excerpt: articles.excerpt,
    featureImage: articles.featureImage,
    byline: sql<string>`COALESCE(NULLIF(TRIM(${articles.byline}), ''), ${authorLines.authorLine})`.as('byline'),
    hasFeaturedContent: sql<boolean>`nullif(btrim(${articles.featureContent}), '') is not null`.as('hasFeaturedContent'),
    subcategorySlug: includeChildren
      ? sql<string | null>`(
        SELECT c.slug
        FROM ${articlesToCategories} ac2
        INNER JOIN ${categories} c ON c.id = ac2.category_id
        WHERE ac2.article_id = ${articles.id}
          AND ac2.category_id IN (${childCategoryIdsSql})
        ORDER BY c."order" ASC, ac2.category_id ASC
        LIMIT 1
      )`
      : sql<string | null>`NULL`,
    subcategoryName: includeChildren
      ? sql<string | null>`(
        SELECT c.name
        FROM ${articlesToCategories} ac2
        INNER JOIN ${categories} c ON c.id = ac2.category_id
        WHERE ac2.article_id = ${articles.id}
          AND ac2.category_id IN (${childCategoryIdsSql})
        ORDER BY c."order" ASC, ac2.category_id ASC
        LIMIT 1
      )`
      : sql<string | null>`NULL`,
  }).from(articles)
    .leftJoin(authorLines, eq(articles.id, authorLines.articleId))
    .where(and(
      eq(articles.published, true),
      inArray(articles.id, articleIdsInCategories),
    ))
    .orderBy(desc(articles.publishedAt))

  const articlesResult = resolvePaginatedImageFields(
    await paginateResults(articlesQuery, event),
    ['featureImage'],
  )

  setCachedResponseHeaders(event, buildEntityCacheTags('category', category.id))

  return {
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: buildImageUrl(category.image),
    ...(includeChildren ? { children } : {}),
    articles: articlesResult,
  }
})
