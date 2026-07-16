import { buildImageUrl, resolvePaginatedImageFields } from '#layers/base/server/utils/imageUrl'
import { fetchCategoryPage } from '#layers/article/server/utils/categoryPage'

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
    image: buildImageUrl(category.image),
    articles: resolvePaginatedImageFields(category.articles, ['featureImage']),
  }
})
