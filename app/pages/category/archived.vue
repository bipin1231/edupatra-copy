<template>
  <div class="main">
    <header class="mb-8">
      <h1 class="heading">
        अभिलेख क्याटेगरी
      </h1>
    </header>

    <div
      v-if="categoryList?.results?.length"
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      <NuxtLink
        v-for="category in categoryList.results"
        :key="category.slug"
        :to="`/category/${category.slug}`"
        class="block p-6 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg hover:shadow-lg transition-shadow"
      >
        <div
          v-if="category.image"
          class="mb-4"
        >
          <NuxtImg
            :src="category.image"
            :alt="category.name"
            class="w-full h-48 object-cover rounded"
            width="360"
            height="360"
            loading="lazy"
          />
        </div>
        <h2 class="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mb-2">
          {{ category.name }}
        </h2>
        <p
          v-if="category.description"
          class="text-neutral-600 dark:text-neutral-400"
        >
          {{ category.description }}
        </p>
        <p class="text-sm text-neutral-500 dark:text-neutral-400 mt-4">
          {{ category.articleCount }} {{ category.articleCount.toString() === '1' ? 'article' : 'articles' }}
        </p>
      </NuxtLink>
    </div>

    <div
      v-if="categoryList?.pagination && categoryList.pagination.pages > 1"
      class="mt-8"
    >
      <SitePagination :pagination="categoryList.pagination" />
    </div>

    <div
      v-else-if="!categoryList?.results?.length"
      class="text-center py-12"
    >
      <p class="text-neutral-500 dark:text-neutral-400">
        अभिलेख क्याटेगरी भेटिएन।
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouteQuery } from '@vueuse/router'

const page = useRouteQuery('page', 1, { transform: Number })

const { data: categoryList, error } = await useFetch('/api/category', {
  query: computed(() => ({
    archived: true,
    page: page.value,
    size: 15,
  })),
})

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

useSeoMeta({
  title: 'अभिलेख क्याटेगरी',
  description: 'अभिलेखमा गएका क्याटेगरी हेर्नुहोस्',
})
</script>
