import { listCartoons } from '~/data/cartoons'
import { buildCdnImageUrl } from '#layers/base/server/utils/imageUrl'
import { buildCartoonListCacheTags, setCachedResponseHeaders } from '#layers/article/server/utils/cacheTags'

export default defineEventHandler((event) => {
  setCachedResponseHeaders(event, buildCartoonListCacheTags())
  return {
    results: listCartoons().map(cartoon => ({
      ...cartoon,
      thumb: buildCdnImageUrl(cartoon.thumb, 'thumb'),
    })),
  }
})
