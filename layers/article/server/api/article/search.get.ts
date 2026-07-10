import { articles } from '~~/server/db/schema'
import { and, desc, eq, sql } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const queryParams = getQuery(event)
  const searchTerm = queryParams.q as string

  if (!searchTerm || typeof searchTerm !== 'string' || searchTerm.trim().length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Search query parameter "q" is required',
    })
  }

  const db = useDb()
  const trimmedSearch = searchTerm.trim()
  const searchPattern = `%${trimmedSearch}%`

  const query = db.select({
    title: articles.title,
    slug: articles.slug,
    excerpt: articles.excerpt,
    featureImage: articles.featureImage,
    publishedAt: articles.publishedAt,
  })
    .from(articles)
    .where(
      and(
        eq(articles.published, true),
        sql`(${articles.title} LIKE ${searchPattern} OR ${articles.content} LIKE ${searchPattern})`,
      ),
    )
    .orderBy(
      // Prioritize content matches over title matches
      sql`CASE 
        WHEN ${articles.title} LIKE ${searchPattern} THEN 0
        WHEN ${articles.content} LIKE ${searchPattern} THEN 1
        ELSE 2 
      END`,
      desc(articles.publishedAt),
    )

  return await paginateResults(query, event)
})
