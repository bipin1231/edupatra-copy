import { getActiveAdsBySlot } from '~~/server/services/site/adQueries'

export default defineEventHandler(async () => {
  return await getActiveAdsBySlot(useDb())
})
