import { fetchArticleBySlug } from '#layers/article/server/utils/articleDetail'
import { buildCdnImageUrl } from '#layers/base/server/utils/imageUrl'
import { buildArticleCacheTags, setCachedResponseHeaders } from '#layers/article/server/utils/cacheTags'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: 'Slug is required' })
  }

  const article = await fetchArticleBySlug(slug)
  if (!article) {
    throw createError({ statusCode: 404, statusMessage: 'Page was not found' })
  }

  setCachedResponseHeaders(event, buildArticleCacheTags(
    article.id,
    article.tags.map(tag => tag.id),
    article.authors.map(author => author.id),
    article.categories.map(category => category.id),
  ))

  return {
    ...article,
    headerImage: buildCdnImageUrl(article.headerImage, 'header'),
    featureImage: buildCdnImageUrl(article.featureImage, 'og'),
    authors: article.authors.map(author => ({
      ...author,
      image: buildCdnImageUrl(author.image, 'square'),
    })),
  }
})
