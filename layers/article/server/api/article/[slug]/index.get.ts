import { buildImageUrl } from '#layers/base/server/utils/imageUrl'
import { fetchArticleBySlug } from '#layers/article/server/utils/articleDetail'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: 'Slug is required' })
  }

  const article = await fetchArticleBySlug(slug)
  if (!article) {
    throw createError({ statusCode: 404, statusMessage: 'Page was not found' })
  }

  return {
    ...article,
    headerImage: buildImageUrl(article.headerImage),
    featureImage: buildImageUrl(article.featureImage),
    authors: article.authors.map(author => ({
      ...author,
      image: buildImageUrl(author.image),
    })),
  }
})
