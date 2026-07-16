import { buildImageUrl, resolvePaginatedImageFields } from '#layers/base/server/utils/imageUrl'
import { fetchAuthorPage } from '#layers/article/server/utils/authorPage'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: 'Slug is required' })
  }

  const author = await fetchAuthorPage(event, slug)
  if (!author) {
    throw createError({ statusCode: 404, statusMessage: 'Author not found' })
  }

  return {
    ...author,
    image: buildImageUrl(author.image),
    articles: resolvePaginatedImageFields(author.articles, ['featureImage']),
  }
})
