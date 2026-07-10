import { getActiveAdsBySlot } from '#layers/site/server/services/adQueries'

export default defineEventHandler(async () => {
  return await getActiveAdsBySlot(useDb())
})
