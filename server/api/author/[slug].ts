import { authors } from '~~/server/db/schema'
import { eq } from 'drizzle-orm'
import { getArticlesByAuthorSlugQuery } from '#layers/article/server/services/articleQueries'
import { toModernArticleListItem } from '#layers/article/server/services/articleSerializers'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: 'Slug is required' })
  }

  const db = useDb()
  const [author] = await db.select().from(authors).where(eq(authors.slug, slug)).limit(1)
  if (!author || author.hideAuthorName) {
    throw createError({ statusCode: 404, statusMessage: 'Author not found' })
  }

  const query = getArticlesByAuthorSlugQuery(db, slug)
  const articlesResult = await paginateResults(query, event)

  return {
    name: author.name,
    slug: author.slug,
    description: author.description,
    image: author.image,
    articles: {
      ...articlesResult,
      results: articlesResult.results.map(toModernArticleListItem),
    },
  }
})
