import { and, asc, desc, eq, gte, isNotNull, lte, sql } from 'drizzle-orm'
import { articles, articlesToCategories, categories } from '~~/server/db/schema'
import { buildImageUrl } from '#layers/base/server/utils/imageUrl'
import { buildArchiveOverviewCacheTags, setCachedResponseHeaders } from '#layers/article/server/utils/cacheTags'
import { EDGE_CACHE_CONTROL_12H } from '#layers/base/shared/cachePolicy'
import { articleCardImageSql } from '#layers/article/server/utils/articleCardImage'

const ARCHIVED_CATEGORIES_LIMIT = 15

const articleSelect = {
  title: articles.title,
  slug: articles.slug,
  excerpt: articles.excerpt,
  featureImage: articleCardImageSql(),
  publishedAt: articles.publishedAt,
} as const

function minusYears(base: Date, years: number): Date {
  return new Date(Date.UTC(base.getUTCFullYear() - years, base.getUTCMonth(), base.getUTCDate()))
}

function endOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999))
}

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
}

function isoDateYmd(date: Date): string {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function withResolvedFeatureImage<T extends { featureImage: string | null }>(item: T) {
  return {
    ...item,
    featureImage: buildImageUrl(item.featureImage),
  }
}

export default defineEventHandler(async (event) => {
  const db = useDb()

  const recentArticles = await db
    .select(articleSelect)
    .from(articles)
    .where(eq(articles.published, true))
    .orderBy(desc(articles.publishedAt), asc(articles.slug))
    .limit(4)

  const now = new Date()
  const targetDate = minusYears(now, 5)
  const targetDateEnd = endOfUtcDay(targetDate)
  const targetDateYmd = isoDateYmd(targetDate)

  const [closestArticle] = await db
    .select({
      publishedAt: articles.publishedAt,
    })
    .from(articles)
    .where(and(
      eq(articles.published, true),
      isNotNull(articles.publishedAt),
      lte(articles.publishedAt, targetDateEnd),
    ))
    .orderBy(desc(articles.publishedAt), desc(articles.id))
    .limit(1)

  let articlesFiveYearsAgo: {
    title: string
    slug: string
    excerpt: string | null
    featureImage: string | null
    publishedAt: Date | null
  }[] = []

  if (closestArticle?.publishedAt) {
    const dayStart = startOfUtcDay(closestArticle.publishedAt)
    const dayEnd = endOfUtcDay(closestArticle.publishedAt)

    articlesFiveYearsAgo = await db
      .select(articleSelect)
      .from(articles)
      .where(and(
        eq(articles.published, true),
        isNotNull(articles.publishedAt),
        gte(articles.publishedAt, dayStart),
        lte(articles.publishedAt, dayEnd),
      ))
      .orderBy(desc(articles.publishedAt), asc(articles.slug))
      .limit(8)
  }

  const archivedCategories = await db
    .select({
      name: categories.name,
      slug: categories.slug,
      order: categories.order,
      isArchived: categories.isArchived,
      articleCount: sql<number>`COUNT(DISTINCT CASE WHEN ${articles.published} = true THEN ${articlesToCategories.articleId} ELSE NULL END)`.as('articleCount'),
    })
    .from(categories)
    .leftJoin(articlesToCategories, eq(categories.id, articlesToCategories.categoryId))
    .leftJoin(articles, eq(articlesToCategories.articleId, articles.id))
    .where(eq(categories.isArchived, true))
    .groupBy(categories.id, categories.name, categories.slug, categories.order, categories.isArchived)
    .orderBy(desc(sql`"articleCount"`))
    .limit(ARCHIVED_CATEGORIES_LIMIT)

  setCachedResponseHeaders(event, buildArchiveOverviewCacheTags(), {
    edgeCacheControl: EDGE_CACHE_CONTROL_12H,
  })

  return {
    recentArticles: recentArticles.map(withResolvedFeatureImage),
    articlesFiveYearsAgo: {
      targetDate: targetDateYmd,
      matchedDate: closestArticle?.publishedAt
        ? isoDateYmd(closestArticle.publishedAt)
        : null,
      items: articlesFiveYearsAgo.map(withResolvedFeatureImage),
    },
    archivedCategories,
  }
})
