<template>
  <div class="main">
    <header>
      <h1 class="heading">
        All Articles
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
      v-else-if="!data?.results?.length && !pending"
      class="text-center py-20 bg-neutral-50 dark:bg-neutral-900 rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800"
    >
      <p class="text-neutral-500 dark:text-neutral-400">
        No articles found.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouteQuery } from '@vueuse/router'

const page = useRouteQuery('page', 1, { transform: Number })

const { data, pending, error } = await useFetch('/api/article', {
  query: computed(() => ({
    page: page.value,
  })),
})

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

useSeoMeta({
  title: 'Articles',
  description: 'Listing of all articles',
})
</script>
