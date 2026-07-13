import type { Ref } from 'vue'
import { computed, ref, watch } from 'vue'

type Pagination = {
  page: number
  size: number
  count: number
  pages: number
}

export type PaginatedResponse<T> = {
  results: T[]
  pagination: Pagination
}

export function useInfiniteApiPagination<T>(
  url: Ref<string | null>,
  options?: {
    immediate?: boolean
    /** If page 1 is already in memory (e.g. sidebar fetch), skip the first network request. */
    getSeededFirstPage?: () => PaginatedResponse<T> | null
  },
) {
  const items = ref<T[]>([])
  const loading = ref(false)
  const error = ref<unknown>(null)

  const currentPage = ref(1)
  const totalPages = ref<number | null>(null)

  const hasMore = computed(() => {
    if (totalPages.value == null)
      return true
    return currentPage.value <= totalPages.value
  })

  function applyPageResponse(page: number, res: PaginatedResponse<T>) {
    if (page === 1)
      items.value = res.results
    else
      items.value = [...items.value, ...res.results]

    totalPages.value = res.pagination.pages
    currentPage.value = page + 1
  }

  async function loadPage(page: number) {
    if (!url.value)
      return

    if (page === 1) {
      const seeded = options?.getSeededFirstPage?.()
      if (seeded) {
        applyPageResponse(1, seeded)
        return
      }
    }

    loading.value = true
    error.value = null

    try {
      const res = await $fetch<PaginatedResponse<T>>(url.value, {
        query: { page },
      })

      applyPageResponse(page, res)
    }
    catch (e) {
      error.value = e
    }
    finally {
      loading.value = false
    }
  }

  async function loadNext() {
    if (loading.value || !hasMore.value)
      return
    await loadPage(currentPage.value)
  }

  function reset() {
    items.value = []
    loading.value = false
    error.value = null
    currentPage.value = 1
    totalPages.value = null
  }

  watch(url, async (next) => {
    if (!next) {
      reset()
      return
    }
    reset()
    const immediate = options?.immediate ?? true
    if (immediate)
      await loadPage(1)
  }, { immediate: true })

  return {
    items,
    loading,
    error,
    hasMore,
    loadNext,
    reset,
  }
}
