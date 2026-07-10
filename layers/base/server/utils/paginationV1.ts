import type { H3Event } from 'h3'
import { count } from 'drizzle-orm'

const DEFAULT_PAGE_SIZE = 20
const NESTED_PAGE_SIZE = 10

type PaginateableQuery<TQuery> = {
  limit: (limit: number | undefined) => PaginateableQuery<TQuery>
  offset: (offset: number | undefined) => PaginateableQuery<TQuery>
  orderBy: (orderBy: string) => PaginateableQuery<TQuery>
}

type V1Pagination = {
  count: number
  page: number
  pages: number
  previous: string | null
  next: string | null
  size: number
}

function buildPageUrl(event: H3Event, page: number, size: number) {
  const requestUrl = getRequestURL(event)
  const url = new URL(requestUrl.href)
  url.searchParams.set('page', String(page))
  url.searchParams.set('size', String(size))
  return url.pathname + url.search
}

export async function paginateResultsV1<TQuery>(
  query: TQuery,
  event: H3Event,
  options?: { pageSize?: number },
) {
  const queryParams = getQuery(event)
  const page = queryParams.page ? parseInt(queryParams.page as string) : 1
  const size = options?.pageSize ?? (queryParams.size ? parseInt(queryParams.size as string) : DEFAULT_PAGE_SIZE)
  const offset = (page - 1) * size

  const results = await (query as PaginateableQuery<TQuery>)
    .limit(size)
    .offset(offset)

  // @ts-expect-error drizzle query config
  query.config.fields = { resultCount: count() }

  const [{ resultCount }] = await (query as PaginateableQuery<TQuery>).limit(undefined).offset(undefined).orderBy('1') as unknown as { resultCount: number }[]
  const pages = Math.max(1, Math.ceil(resultCount / size))

  if (page > pages && resultCount > 0) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Page not found',
    })
  }

  const pagination: V1Pagination = {
    count: resultCount,
    page,
    pages,
    previous: page > 1 ? buildPageUrl(event, page - 1, size) : null,
    next: page < pages ? buildPageUrl(event, page + 1, size) : null,
    size,
  }

  return {
    pagination,
    results: results as unknown as Awaited<Promise<TQuery>>,
  }
}

export const V1_DEFAULT_PAGE_SIZE = DEFAULT_PAGE_SIZE
export const V1_NESTED_PAGE_SIZE = NESTED_PAGE_SIZE
