import { fetchAuthorPage } from '#layers/article/server/utils/authorPage'
import { buildCdnImageUrl } from '#layers/base/server/utils/imageUrl'
import { buildEntityCacheTags, setCachedResponseHeaders } from '#layers/article/server/utils/cacheTags'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: 'Slug is required' })
  }

  const author = await fetchAuthorPage(event, slug)
  if (!author) {
    throw createError({ statusCode: 404, statusMessage: 'Author not found' })
  }

  setCachedResponseHeaders(event, buildEntityCacheTags('author', author.id))

  return {
    ...author,
    image: buildCdnImageUrl(author.image, 'square'),
    articles: {
      ...author.articles,
      results: author.articles.results.map(article => ({
        ...article,
        featureImage: buildCdnImageUrl(article.featureImage, 'snippet'),
      })),
    },
  }
})
