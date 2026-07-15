import { articles } from '~~/server/db/schema'
import { and, asc, desc, eq, gte, isNotNull, lte, sql } from 'drizzle-orm'
import { resolvePaginatedImageFields } from '#layers/base/server/utils/imageUrl'

/** Escape `%`, `_`, and `\` for use in `ILIKE ... ESCAPE '\\'`. */
function escapeLikePattern(value: string): string {
  return value.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_')
}

export default defineEventHandler(async (event) => {
  const db = useDb()
  const queryParams = getQuery(event)

  const yearRaw = queryParams.year
  const year = yearRaw != null && yearRaw !== ''
    ? parseInt(String(yearRaw), 10)
    : NaN
  const validYear = Number.isInteger(year) && year >= 1900 && year <= 2100

  const qRaw = queryParams.q
  const qStr = Array.isArray(qRaw) ? qRaw[0] : qRaw
  const qTrimmed = typeof qStr === 'string' ? qStr.trim() : ''
  const hasSearch = qTrimmed.length > 0

  const conditions = [eq(articles.published, true)]

  if (validYear) {
    conditions.push(isNotNull(articles.publishedAt))
    conditions.push(gte(articles.publishedAt, new Date(`${year}-01-01T00:00:00.000Z`)))
    conditions.push(lte(articles.publishedAt, new Date(`${year}-12-31T23:59:59.999Z`)))
  }

  if (hasSearch) {
    const ilikePattern = `%${escapeLikePattern(qTrimmed)}%`
    conditions.push(sql`${articles.title} ILIKE ${ilikePattern} ESCAPE '\\'`)
  }

  const query = db.select({
    title: articles.title,
    slug: articles.slug,
    excerpt: articles.excerpt,
    featureImage: articles.featureImage,
    publishedAt: articles.publishedAt,
  })
    .from(articles)
    .where(and(...conditions))
    .orderBy(desc(articles.publishedAt), asc(articles.slug))

  return resolvePaginatedImageFields(await paginateResults(query, event), ['featureImage'])
})
