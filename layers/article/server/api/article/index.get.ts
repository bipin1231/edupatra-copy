import { articles } from '~~/server/db/schema'
import { desc, eq } from 'drizzle-orm'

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
    .orderBy(desc(articles.publishedAt))

  return await paginateResults(query, event)
})
