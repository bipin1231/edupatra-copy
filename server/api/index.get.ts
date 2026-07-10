import { buildWebIndexData } from '~~/server/services/article/homepageIndex'

export default defineEventHandler(async () => {
  return await buildWebIndexData(useDb())
})
