import { articles } from '~~/server/db/schema'
import { and, asc, desc, eq, gte, isNotNull, lte, sql } from 'drizzle-orm'
import { resolvePaginatedImageFields } from '#layers/base/server/utils/imageUrl'
import { BS_MAX_YEAR, BS_MIN_YEAR, bsYearToAdDateRange } from '#layers/base/utils/calendarDate'
import { buildArticleListCacheTags, setCachedResponseHeaders } from '#layers/article/server/utils/cacheTags'
import { articleCardImageSql } from '#layers/article/server/utils/articleCardImage'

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
  /** `year` is Bikram Sambat (e.g. 2083). */
  const validBsYear = Number.isInteger(year) && year >= BS_MIN_YEAR && year <= BS_MAX_YEAR

  const ymd = /^\d{4}-\d{2}-\d{2}$/
  const fromRaw = queryParams.from
  const toRaw = queryParams.to
  const fromStr = typeof fromRaw === 'string' ? fromRaw : Array.isArray(fromRaw) ? fromRaw[0] : ''
  const toStr = typeof toRaw === 'string' ? toRaw : Array.isArray(toRaw) ? toRaw[0] : ''
  const validFrom = typeof fromStr === 'string' && ymd.test(fromStr)
  const validTo = typeof toStr === 'string' && ymd.test(toStr)

  const qRaw = queryParams.q
  const qStr = Array.isArray(qRaw) ? qRaw[0] : qRaw
  const qTrimmed = typeof qStr === 'string' ? qStr.trim() : ''
  const hasSearch = qTrimmed.length > 0

  const conditions = [eq(articles.published, true)]

  if (validFrom || validTo) {
    conditions.push(isNotNull(articles.publishedAt))
    if (validFrom)
      conditions.push(gte(articles.publishedAt, new Date(`${fromStr}T00:00:00.000Z`)))
    if (validTo)
      conditions.push(lte(articles.publishedAt, new Date(`${toStr}T23:59:59.999Z`)))
  }
  else if (validBsYear) {
    const { from: bsFrom, to: bsTo } = bsYearToAdDateRange(year)
    conditions.push(isNotNull(articles.publishedAt))
    conditions.push(gte(articles.publishedAt, new Date(`${bsFrom}T00:00:00.000Z`)))
    conditions.push(lte(articles.publishedAt, new Date(`${bsTo}T23:59:59.999Z`)))
  }

  if (hasSearch) {
    const ilikePattern = `%${escapeLikePattern(qTrimmed)}%`
    conditions.push(sql`${articles.title} ILIKE ${ilikePattern} ESCAPE '\\'`)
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
    .where(and(...conditions))
    .orderBy(desc(articles.publishedAt), asc(articles.slug))

  setCachedResponseHeaders(event, buildArticleListCacheTags())

  return resolvePaginatedImageFields(await paginateResults(query, event), ['featureImage'])
})
