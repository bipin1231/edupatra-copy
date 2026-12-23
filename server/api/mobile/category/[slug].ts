import { fetchCategoryPage } from '#layers/article/server/utils/categoryPage'
import { buildCdnImageUrl } from '#layers/base/server/utils/imageUrl'
import { mobileArticleImageUrl } from '#layers/article/server/utils/articleGeneratedImage'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: 'Slug is required' })
  }

  const category = await fetchCategoryPage(event, slug)
  if (!category) {
    throw createError({ statusCode: 404, statusMessage: 'Category not found' })
  }

  return {
    ...category,
    image: buildCdnImageUrl(category.image, 'og'),
    articles: {
      ...category.articles,
      results: category.articles.results.map(article => ({
        ...article,
        featureImage: mobileArticleImageUrl(article, article.featureImage, 'snippet'),
      })),
    },
  }
})
