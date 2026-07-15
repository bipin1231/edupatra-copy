<template>
  <div class="main">
    <header class="mb-8">
      <NuxtLink
        to="/category"
        class="inline-flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400 hover:text-accent mb-4 transition-colors"
      >
        <UIcon
          name="lucide:chevron-left"
          class="w-4 h-4"
        />
        Back to Categories
      </NuxtLink>

      <h1 class="heading">
        {{ obj?.name }}
      </h1>
      <!-- Category Image -->
      <div
        v-if="obj?.image"
        class="mb-4"
      >
        <!-- provider="cloudflare" disabled: absolute media URLs -->
        <NuxtImg
          :src="obj.image"
          :alt="obj.name"
          class="max-h-96 object-cover rounded-lg"
          width="720"
          height="720"
          loading="lazy"
        />
      </div>
      <p
        v-if="obj?.description"
        class="subheading whitespace-pre-line"
      >
        {{ obj.description }}
      </p>
    </header>

    <!-- Articles List -->
    <h2 class="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-4">
      Articles
    </h2>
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
const { data: obj, error } = await useFetch(`/api/category/${slug}`, {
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
  title: obj.value?.name,
  description: obj.value?.description || `Articles in ${obj.value?.name}`,
})
</script>
