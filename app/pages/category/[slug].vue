<template>
  <div class="main">
    <header class="mb-8">
      <h1 class="heading">
        {{ obj?.name }}
      </h1>
    </header>

    <div
      v-if="obj?.articles && obj.articles.results.length > 0"
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      <ArticleCard
        v-for="article in obj.articles.results"
        :key="article.slug"
        :obj="article"
      />
    </div>
    <div
      v-if="obj?.articles?.pagination?.pages && obj.articles.pagination.pages > 1"
      class="mt-8"
    >
      <SitePagination :pagination="obj.articles.pagination" />
    </div>

    <div
      v-else-if="!obj?.articles?.results?.length"
      class="text-center py-12"
    >
      <p class="text-neutral-500 dark:text-neutral-400">
        No articles found in this category.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouteQuery } from '@vueuse/router'

const route = useRoute()
const slug = route.params.slug as string

const page = useRouteQuery('page', '1', { transform: Number })
const mirrorDocumentCache = useMirroredDocumentCache()
const { data: obj, error } = await useFetch(`/api/category/${slug}`, {
  query: computed(() => ({
    page: page.value,
  })),
  onResponse: ({ response }) => mirrorDocumentCache(response),
})

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

applyPageSeo(() => ({
  title: obj.value?.name,
  description: obj.value?.description || `${obj.value?.name} का लेखहरू`,
  image: obj.value?.image,
  jsonLdType: 'CollectionPage',
}))
</script>
