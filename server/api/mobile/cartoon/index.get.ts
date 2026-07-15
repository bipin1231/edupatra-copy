import { listCartoons } from '~/data/cartoons'

export default defineEventHandler(() => {
  return {
    results: listCartoons(),
  }
})
