import { getCartoonsQuery, getCartoonBySlug, toCartoonListItem, toCartoonDetail } from '~~/server/services/cartoon/cartoonQueries'

export default defineEventHandler(async () => {
  const db = useDb()
  const cartoons = await getCartoonsQuery(db)
  return cartoons.map(toCartoonListItem)
})
