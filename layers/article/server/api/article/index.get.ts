import { articles } from '~~/server/db/schema'
import { asc, desc, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const db = useDb()

  const query = db.select({
    title: articles.title,
    slug: articles.slug,
    excerpt: articles.excerpt,
    featureImage: articles.featureImage,
    publishedAt: articles.publishedAt,
  })
    .from(articles)
    .where(eq(articles.published, true))
    .orderBy(desc(articles.publishedAt), asc(articles.slug))

  return await paginateResults(query, event)
})
