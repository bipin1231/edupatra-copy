import type { PaginatedResponse } from './useInfiniteApiPagination'

/** Client-only store so we never call `useState` at module scope or from non-setup callbacks. */
const page1BySlug: Record<string, PaginatedResponse<unknown>> = {}

export function setRelatedArticlesPage1Cache<T>(slug: string, data: PaginatedResponse<T>) {
  if (!import.meta.client || !slug) return
  page1BySlug[slug] = data as PaginatedResponse<unknown>
}

export function peekRelatedArticlesPage1Cache<T>(slug: string): PaginatedResponse<T> | null {
  if (!import.meta.client || !slug) return null
  const row = page1BySlug[slug]
  return row ? (row as PaginatedResponse<T>) : null
}
