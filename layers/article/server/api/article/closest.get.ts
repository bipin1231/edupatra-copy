import { and, desc, eq, isNotNull, lte } from 'drizzle-orm'
import { articles } from '~~/server/db/schema'
import { buildImageUrl } from '#layers/base/server/utils/imageUrl'

/**
 * Query: `date=YYYY-MM-DD` - returns the published article with the latest
 * `publishedAt` on or before that calendar day (never after).
 */
export default defineEventHandler(async (event) => {
  const raw = getQuery(event).date
  const dateStr = typeof raw === 'string' ? raw : Array.isArray(raw) ? raw[0] : ''

  if (!dateStr || typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Query "date" is required as YYYY-MM-DD',
    })
  }

  const endOfDay = new Date(`${dateStr}T23:59:59.999Z`)

  const db = useDb()
  const rows = await db
    .select({
      title: articles.title,
      slug: articles.slug,
      excerpt: articles.excerpt,
      featureImage: articles.featureImage,
      publishedAt: articles.publishedAt,
    })
    .from(articles)
    .where(and(
      eq(articles.published, true),
      isNotNull(articles.publishedAt),
      lte(articles.publishedAt, endOfDay),
    ))
    .orderBy(desc(articles.publishedAt), desc(articles.id))
    .limit(1)

  const row = rows[0]
  if (!row) {
    throw createError({
      statusCode: 404,
      statusMessage: 'No article on or before that date',
    })
  }

  return {
    ...row,
    featureImage: buildImageUrl(row.featureImage),
  }
})
