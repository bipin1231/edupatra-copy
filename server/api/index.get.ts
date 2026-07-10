import { buildWebIndexData } from '#layers/article/server/services/homepageIndex'

export default defineEventHandler(async () => {
  return await buildWebIndexData(useDb())
})
