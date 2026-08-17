import { listCartoons } from '~/data/cartoons'
import { buildCdnImageUrl } from '#layers/base/server/utils/imageUrl'

export default defineEventHandler(() => {
  return {
    results: listCartoons().map(cartoon => ({
      ...cartoon,
      thumb: buildCdnImageUrl(cartoon.thumb, 'thumb'),
    })),
  }
})
