import { getCartoonBySlug, getOtherCartoons } from '~/data/cartoons'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: 'Slug is required' })
  }

  const cartoon = getCartoonBySlug(slug)
  if (!cartoon) {
    throw createError({ statusCode: 404, statusMessage: 'Cartoon not found' })
  }

  return {
    ...cartoon,
    others: getOtherCartoons(slug),
  }
})
