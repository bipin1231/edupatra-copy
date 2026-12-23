import { articles, articlesToTags, tags } from '~~/server/db/schema'
import { and, desc, eq, sql } from 'drizzle-orm'
import { buildImageUrl, resolvePaginatedImageFields } from '#layers/base/server/utils/imageUrl'
import { buildEntityCacheTags, setCachedResponseHeaders } from '#layers/article/server/utils/cacheTags'
import { articleCardImageSql } from '#layers/article/server/utils/articleCardImage'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Slug is required',
    })
  }

  const db = useDb()

  // Get the tag with its ID
  const tagResult = await db.select({
    id: tags.id,
    name: tags.name,
    slug: tags.slug,
    description: tags.description,
    image: tags.image,
  }).from(tags).where(eq(tags.slug, slug)).limit(1)

  if (!tagResult[0]) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Tag not found',
    })
  }

  const tag = tagResult[0]

  const query = db.select({
    title: articles.title,
    slug: articles.slug,
    excerpt: articles.excerpt,
    featureImage: articleCardImageSql(),
    publishedAt: articles.publishedAt,
    byline: articles.byline,
    hasFeaturedContent: sql<boolean>`nullif(btrim(${articles.featureContent}), '') is not null`.as('hasFeaturedContent'),
  }).from(articles).innerJoin(articlesToTags, eq(articles.id, articlesToTags.articleId)).where(and(eq(articlesToTags.tagId, tag.id), eq(articles.published, true))).orderBy(desc(articles.publishedAt))

  const articlesResult = resolvePaginatedImageFields(
    await paginateResults(query, event),
    ['featureImage'],
  )

  setCachedResponseHeaders(event, buildEntityCacheTags('tag', tag.id))

  return {
    ...tag,
    image: buildImageUrl(tag.image),
    articles: articlesResult,
  }
})
