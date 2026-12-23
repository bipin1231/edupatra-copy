import { fetchArticleBySlug } from '#layers/article/server/utils/articleDetail'
import { buildCdnImageUrl } from '#layers/base/server/utils/imageUrl'
import { mobileArticleImageUrl } from '#layers/article/server/utils/articleGeneratedImage'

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
    headerImage: buildCdnImageUrl(article.headerImage, 'header'),
    // Same order as the website's og:image: feature image, then header image, then the
    // generated title card, so featureImage is never null.
    featureImage: mobileArticleImageUrl(
      { slug, title: article.title },
      article.featureImage || article.headerImage,
      'og',
    ),
    authors: article.authors.map(author => ({
      ...author,
      image: buildCdnImageUrl(author.image, 'square'),
    })),
  }
})
