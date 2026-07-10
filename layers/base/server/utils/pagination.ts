import type { H3Event } from 'h3'
import { count } from 'drizzle-orm'

const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 200

type PaginateableQuery<TQuery> = {
  limit: (limit: number | undefined) => PaginateableQuery<TQuery>
  offset: (offset: number | undefined) => PaginateableQuery<TQuery>
  orderBy: (orderBy: string) => PaginateableQuery<TQuery>
}

type Pagination = {
  page: number
  size: number
  count: number
  pages: number
}

export async function paginateResults<TQuery>(
  query: TQuery,
  event: H3Event,
) {
  const queryParams = getQuery(event)
  const page = queryParams.page ? parseInt(queryParams.page as string) : 1
  const paginationConfig = useRuntimeConfig().public.pagination
  let size = Number(queryParams.size ?? (paginationConfig && typeof paginationConfig === 'object' && 'defaultSize' in paginationConfig && typeof paginationConfig.defaultSize === 'number' ? paginationConfig.defaultSize : DEFAULT_PAGE_SIZE))
  const maxSize = paginationConfig && typeof paginationConfig === 'object' && 'maxSize' in paginationConfig && typeof paginationConfig.maxSize === 'number' ? Number(paginationConfig.maxSize) : MAX_PAGE_SIZE
  if (size > maxSize) {
    size = maxSize
  }
  const offset = (page - 1) * size

  const results = await (query as PaginateableQuery<TQuery>)
    .limit(size)
    .offset(offset)

  // @ts-expect-error - config is available in runtime but not in type
  query.config.fields = { resultCount: count() }

  const [{ resultCount }] = await (query as PaginateableQuery<TQuery>).limit(undefined).offset(undefined).orderBy('1') as unknown as { resultCount: number }[]
  const pages = Math.max(1, Math.ceil(resultCount / size))

  if (resultCount > 0 && page > pages) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Page not found',
    })
  }

  return {
    results: results as unknown as Awaited<Promise<TQuery>>,
    pagination: {
      page,
      size,
      count: resultCount,
      pages,
    } as Pagination,
  }
}
