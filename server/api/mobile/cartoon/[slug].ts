import { getCartoonBySlug } from '~/data/cartoons'

export default defineEventHandler((event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: 'Slug is required' })
  }

  const cartoon = getCartoonBySlug(slug)
  if (!cartoon) {
    throw createError({ statusCode: 404, statusMessage: 'Cartoon not found' })
  }

  return cartoon
})
