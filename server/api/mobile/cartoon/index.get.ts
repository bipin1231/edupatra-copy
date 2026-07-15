import { listCartoons } from '~/data/cartoons'
import { paginateArray } from '~~/server/utils/mobile/paginateArray'

export default defineEventHandler(async (event) => {
  return paginateArray(listCartoons(), event)
})
