import { articles } from '~~/server/db/schema'
import { eq } from 'drizzle-orm'
import { buildImageUrl } from '#layers/base/server/utils/imageUrl'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Slug is required',
    })
  }

  const db = useDb()

  // Get the article
  const articleResult = await db.select({
    title: articles.title,
    subtitle: articles.subtitle,
    content: articles.content,
    excerpt: articles.excerpt,
    headerImage: articles.headerImage,
    headerImageCaption: articles.headerImageCaption,
    featureContent: articles.featureContent,
    featureImage: articles.featureImage,
    publishedAt: articles.publishedAt,
    updatedAt: articles.updatedAt,
  }).from(articles).where(eq(articles.slug, slug)).limit(1)

  if (!articleResult[0]) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Page was not found',
    })
  }

  return {
    ...articleResult[0],
    headerImage: buildImageUrl(articleResult[0].headerImage),
    featureImage: buildImageUrl(articleResult[0].featureImage),
  }
})
