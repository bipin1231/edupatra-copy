import { tags } from '~~/server/db/schema'
import { eq } from 'drizzle-orm'
import { getArticlesByTagSlugQuery } from '#layers/article/server/services/articleQueries'
import { toModernArticleListItem, toTagV1 } from '#layers/article/server/services/articleSerializers'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: 'Slug is required' })
  }

  const db = useDb()
  const [tag] = await db.select().from(tags).where(eq(tags.slug, slug)).limit(1)
  if (!tag) {
    throw createError({ statusCode: 404, statusMessage: 'Tag not found' })
  }

  const query = getArticlesByTagSlugQuery(db, slug)
  const articlesResult = await paginateResults(query, event)

  return {
    ...toTagV1(tag),
    articles: {
      ...articlesResult,
      results: articlesResult.results.map(toModernArticleListItem),
    },
  }
})
