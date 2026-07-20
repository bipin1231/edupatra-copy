<template>
  <div class="main">
    <header class="mb-6">
      <h1 class="heading">
        सबै समाचार
      </h1>
    </header>

    <div
      class="mb-8 rounded-lg border border-neutral-200 bg-neutral-50/80 p-3 dark:border-neutral-700 dark:bg-neutral-900/50 sm:p-4"
    >
      <div class="grid gap-3 sm:grid-cols-2 sm:gap-x-4 lg:grid-cols-[1fr_auto] lg:items-end">
        <form
          class="flex min-w-0 flex-col gap-1"
          @submit.prevent="applyFilters"
        >
          <label
            for="article-search"
            class="text-xs font-medium text-neutral-600 dark:text-neutral-400"
          >शीर्षक खोज</label>
          <div class="flex gap-2">
            <input
              id="article-search"
              v-model="searchInput"
              type="search"
              placeholder="उदा. परीक्षा, शिक्षक..."
              class="min-w-0 flex-1 border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100"
            >
            <button
              type="submit"
              class="shrink-0 border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium text-neutral-900 hover:bg-neutral-100 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700"
            >
              खोज्नुहोस्
            </button>
          </div>
        </form>

        <div class="flex min-w-0 flex-col gap-1">
          <label
            for="article-year"
            class="text-xs font-medium text-neutral-600 dark:text-neutral-400"
          >वर्ष</label>
          <div class="flex gap-2">
            <select
              id="article-year"
              v-model="yearInput"
              class="min-w-0 flex-1 border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100"
            >
              <option value="">
                सबै वर्ष
              </option>
              <option
                v-for="y in availableYears"
                :key="y"
                :value="String(y)"
              >
                {{ y }}
              </option>
            </select>
            <button
              type="button"
              class="shrink-0 border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium text-neutral-900 hover:bg-neutral-100 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700"
              @click="applyFilters"
            >
              लागू गर्नुहोस्
            </button>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="data?.results?.length"
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
    >
      <ArticleCard
        v-for="article in data.results"
        :key="article.slug"
        :obj="article"
      />
    </div>

    <div
      v-if="data?.pagination && data.pagination.pages > 1"
      class="mt-12"
    >
      <SitePagination :pagination="data.pagination" />
    </div>

    <div
      v-else-if="!data?.results?.length && !pending"
      class="text-center py-20 bg-neutral-50 dark:bg-neutral-900 rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800"
    >
      <p class="text-neutral-500 dark:text-neutral-400">
        कुनै समाचार भेटिएन।
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouteQuery } from '@vueuse/router'

const page = useRouteQuery('page', 1, { transform: Number })
const year = useRouteQuery('year', '')
const q = useRouteQuery('q', '')
const from = useRouteQuery('from', '')
const to = useRouteQuery('to', '')

const searchInput = ref(q.value || '')
const yearInput = ref(year.value || '')

watch(q, (value) => {
  searchInput.value = value || ''
})
watch(year, (value) => {
  yearInput.value = value || ''
})

const availableYears: number[] = []
for (let y = new Date().getFullYear(); y >= 2010; y--) {
  availableYears.push(y)
}

function applyFilters() {
  const query: Record<string, string> = { page: '1' }
  const search = searchInput.value.trim()
  if (search)
    query.q = search
  if (yearInput.value)
    query.year = yearInput.value
  if (from.value)
    query.from = from.value
  if (to.value)
    query.to = to.value
  navigateTo({ path: '/article', query })
}

const { data, pending, error } = await useFetch('/api/article', {
  query: computed(() => {
    const query: Record<string, string | number> = {
      page: page.value,
    }
    if (year.value)
      query.year = year.value
    if (q.value)
      query.q = q.value
    if (from.value)
      query.from = from.value
    if (to.value)
      query.to = to.value
    return query
  }),
})

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

useSeoMeta({
  title: 'सबै समाचार',
  description: 'Edupatra का सबै समाचारको सूची',
})
</script>
