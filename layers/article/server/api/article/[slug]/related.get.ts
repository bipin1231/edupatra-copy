import { fetchRelatedArticlesByCategoryFromSlug } from '../../../utils/related'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Slug is required',
    })
  }

  const query = getQuery(event)
  const page = Number.parseInt(String(query.page ?? '1'), 10)

  // Requirement: always return 10 items per page for related.
  return await fetchRelatedArticlesByCategoryFromSlug(slug, page, 10)
})
