import type { H3Event } from 'h3'

const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 200

export function paginateArray<T>(items: T[], event: H3Event) {
  const queryParams = getQuery(event)
  const page = queryParams.page ? Number.parseInt(queryParams.page as string, 10) : 1
  const paginationConfig = useRuntimeConfig().public.pagination
  let size = Number(
    queryParams.size
    ?? (paginationConfig && typeof paginationConfig === 'object' && 'defaultSize' in paginationConfig && typeof paginationConfig.defaultSize === 'number'
      ? paginationConfig.defaultSize
      : DEFAULT_PAGE_SIZE),
  )
  const maxSize = paginationConfig && typeof paginationConfig === 'object' && 'maxSize' in paginationConfig && typeof paginationConfig.maxSize === 'number'
    ? Number(paginationConfig.maxSize)
    : MAX_PAGE_SIZE
  if (size > maxSize) {
    size = maxSize
  }
  if (!Number.isFinite(page) || page < 1 || !Number.isFinite(size) || size < 1) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid pagination',
    })
  }

  const count = items.length
  const pages = Math.max(1, Math.ceil(count / size))

  if (count > 0 && page > pages) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Page not found',
    })
  }

  const offset = (page - 1) * size
  return {
    results: items.slice(offset, offset + size),
    pagination: {
      page,
      size,
      count,
      pages,
    },
  }
}
