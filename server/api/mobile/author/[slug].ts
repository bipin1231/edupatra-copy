import { fetchAuthorPage } from '#layers/article/server/utils/authorPage'
import { buildCdnImageUrl } from '#layers/base/server/utils/imageUrl'
import { mobileArticleImageUrl } from '#layers/article/server/utils/articleGeneratedImage'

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
    image: buildCdnImageUrl(author.image, 'square'),
    articles: {
      ...author.articles,
      results: author.articles.results.map(article => ({
        ...article,
        featureImage: mobileArticleImageUrl(article, article.featureImage, 'snippet'),
      })),
    },
  }
})
