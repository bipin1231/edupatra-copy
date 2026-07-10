<template>
  <div class="main">
    <header>
      <h1 class="heading">
        Search Results
        <span
          v-if="searchQuery"
          class="text-xl text-neutral-600 dark:text-neutral-400 font-normal"
        >
          for "{{ searchQuery }}"
        </span>
      </h1>
    </header>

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
      v-else-if="!data?.results?.length && !pending && searchQuery"
      class="text-center py-20 bg-neutral-50 dark:bg-neutral-900 rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800"
    >
      <p class="text-neutral-500 dark:text-neutral-400">
        No articles found for "{{ searchQuery }}".
      </p>
    </div>

    <div
      v-else-if="!searchQuery"
      class="text-center py-20 bg-neutral-50 dark:bg-neutral-900 rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800"
    >
      <p class="text-neutral-500 dark:text-neutral-400">
        Please enter a search query.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouteQuery } from '@vueuse/router'

const route = useRoute()
const searchQuery = useRouteQuery('q', '')

const page = useRouteQuery('page', 1, { transform: Number })

const { data, pending, error } = await useFetch('/api/article/search', {
  query: computed(() => ({
    q: searchQuery.value,
    page: page.value,
  })),
  // Don't fetch if no search query
  watch: [searchQuery],
  immediate: !!searchQuery.value && typeof searchQuery.value === 'string' && searchQuery.value.trim().length > 0,
})

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

useSeoMeta({
  title: searchQuery.value ? `Search: ${searchQuery.value}` : 'Search',
  description: `Search results for "${searchQuery.value}"`,
})
</script>

