import { articles, articlesToAuthors, authors } from '~~/server/db/schema'
import { desc, eq, sql } from 'drizzle-orm'
import { buildImageUrl } from '#layers/base/server/utils/imageUrl'
import { buildEntityListCacheTags, setCachedResponseHeaders } from '#layers/article/server/utils/cacheTags'

export default defineEventHandler(async (event) => {
  const db = useDb()

  const authorsResult = await db.select({
    name: authors.name,
    slug: authors.slug,
    description: authors.description,
    image: authors.image,
    articleCount: sql<number>`COUNT(DISTINCT CASE WHEN ${articles.published} = true THEN ${articlesToAuthors.articleId} ELSE NULL END)`.as('articleCount'),
    latestArticleAt: sql<string>`MAX(CASE WHEN ${articles.published} = true THEN ${articles.publishedAt} ELSE NULL END)`.as('latestArticleAt'),
  })
    .from(authors)
    .leftJoin(articlesToAuthors, eq(authors.id, articlesToAuthors.authorId))
    .leftJoin(articles, eq(articlesToAuthors.articleId, articles.id))
    .groupBy(authors.id, authors.name, authors.slug, authors.description, authors.image)
    .orderBy(desc(sql`"articleCount"`))

  setCachedResponseHeaders(event, buildEntityListCacheTags('author'))

  return authorsResult.map(author => ({
    ...author,
    image: buildImageUrl(author.image),
  }))
})
