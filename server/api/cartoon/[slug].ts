import { getCartoonBySlug, toCartoonDetail } from '#layers/cartoon/server/services/cartoonQueries'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: 'Slug is required' })
  }

  const db = useDb()
  const cartoon = await getCartoonBySlug(db, slug)
  if (!cartoon) {
    throw createError({ statusCode: 404, statusMessage: 'Cartoon not found' })
  }

  return toCartoonDetail(cartoon)
})
