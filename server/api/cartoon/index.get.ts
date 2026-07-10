import { getCartoonsQuery, getCartoonBySlug, toCartoonListItem, toCartoonDetail } from '#layers/cartoon/server/services/cartoonQueries'

export default defineEventHandler(async () => {
  const db = useDb()
  const cartoons = await getCartoonsQuery(db)
  return cartoons.map(toCartoonListItem)
})
