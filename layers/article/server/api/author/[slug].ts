import { articles, articlesToAuthors, authors } from '~~/server/db/schema'
import { and, desc, eq } from 'drizzle-orm'
import { buildImageUrl, resolvePaginatedImageFields } from '#layers/base/server/utils/imageUrl'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Slug is required',
    })
  }

  const db = useDb()

  // Get the author with its ID
  const authorResult = await db.select({
    id: authors.id,
    name: authors.name,
    slug: authors.slug,
    description: authors.description,
    image: authors.image,
    twitterProfile: authors.twitterProfile,
  }).from(authors).where(eq(authors.slug, slug)).limit(1)

  if (!authorResult[0]) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Author not found',
    })
  }

  const author = authorResult[0]

  const query = db.select({
    title: articles.title,
    slug: articles.slug,
    excerpt: articles.excerpt,
    featureImage: articles.featureImage,
    publishedAt: articles.publishedAt,
  }).from(articles).innerJoin(articlesToAuthors, eq(articles.id, articlesToAuthors.articleId)).where(and(eq(articlesToAuthors.authorId, author.id), eq(articles.published, true))).orderBy(desc(articles.publishedAt))

  const articlesResult = resolvePaginatedImageFields(
    await paginateResults(query, event),
    ['featureImage'],
  )

  return {
    ...author,
    image: buildImageUrl(author.image),
    articles: articlesResult,
  }
})
