import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm'
import { articles, homepageTopNews } from '~~/server/db/schema'
import type { DbType } from '#layers/base/server/utils/db'

export const TOP_NEWS_LIMIT = 10

export type TopNewsArticle = {
  articleId: number
  order: number
  title: string
  slug: string
  excerpt: string | null
  featureImage: string | null
  published: boolean
  publishedAt: string | null
}

function toIso(value: Date | string | null): string | null {
  if (!value)
    return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function serializeTopNews(row: {
  articleId: number
  order: number
  title: string
  slug: string
  excerpt: string | null
  featureImage: string | null
  published: boolean
  publishedAt: Date | string | null
}): TopNewsArticle {
  return {
    articleId: row.articleId,
    order: row.order,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    featureImage: row.featureImage,
    published: row.published,
    publishedAt: toIso(row.publishedAt),
  }
}

export async function listTopNews(db: DbType): Promise<TopNewsArticle[]> {
  const rows = await db
    .select({
      articleId: homepageTopNews.articleId,
      order: homepageTopNews.order,
      title: articles.title,
      slug: articles.slug,
      excerpt: articles.excerpt,
      featureImage: articles.featureImage,
      published: articles.published,
      publishedAt: articles.publishedAt,
    })
    .from(homepageTopNews)
    .innerJoin(articles, eq(homepageTopNews.articleId, articles.id))
    .orderBy(asc(homepageTopNews.order), asc(homepageTopNews.id))

  return rows.map(serializeTopNews)
}

export async function compactTopNewsOrder(db: DbType): Promise<void> {
  const rows = await db
    .select({
      id: homepageTopNews.id,
    })
    .from(homepageTopNews)
    .orderBy(asc(homepageTopNews.order), asc(homepageTopNews.id))

  if (rows.length === 0)
    return

  for (const [index, row] of rows.entries()) {
    await db
      .update(homepageTopNews)
      .set({ order: TOP_NEWS_LIMIT * 100 + index })
      .where(eq(homepageTopNews.id, row.id))
  }

  for (const [index, row] of rows.entries()) {
    await db
      .update(homepageTopNews)
      .set({ order: index })
      .where(eq(homepageTopNews.id, row.id))
  }
}

export async function replaceTopNews(db: DbType, articleIds: number[]): Promise<TopNewsArticle[]> {
  await db.delete(homepageTopNews)

  if (articleIds.length > 0) {
    await db.insert(homepageTopNews).values(articleIds.map((articleId, index) => ({
      articleId,
      order: index,
    })))
  }

  return listTopNews(db)
}

export async function assertPublishedArticlesExist(db: DbType, articleIds: number[]): Promise<void> {
  if (articleIds.length === 0)
    return

  const rows = await db
    .select({ id: articles.id })
    .from(articles)
    .where(and(inArray(articles.id, articleIds), eq(articles.published, true)))

  if (rows.length !== articleIds.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'All Top News articles must be published articles.',
    })
  }
}

export async function searchPublishedArticles(db: DbType, query: string): Promise<TopNewsArticle[]> {
  const trimmed = query.trim()
  const likePattern = `%${trimmed.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_')}%`

  const rows = await db
    .select({
      articleId: articles.id,
      order: sql<number>`0`,
      title: articles.title,
      slug: articles.slug,
      excerpt: articles.excerpt,
      featureImage: articles.featureImage,
      published: articles.published,
      publishedAt: articles.publishedAt,
    })
    .from(articles)
    .where(
      trimmed.length > 0
        ? and(eq(articles.published, true), sql`${articles.title} ILIKE ${likePattern} ESCAPE '\\'`)
        : eq(articles.published, true),
    )
    .orderBy(desc(articles.publishedAt), desc(articles.createdAt))
    .limit(20)

  return rows.map(serializeTopNews)
}
