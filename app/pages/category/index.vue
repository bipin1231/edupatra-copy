<template>
  <div class="main">
    <header class="mb-8">
      <h1 class="heading">
        Categories
      </h1>
      <p
        v-if="categories?.results?.length"
        class="subheading"
      >
        Browse articles by category
      </p>
    </header>

    <div
      v-if="categories?.results?.length"
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      <NuxtLink
        v-for="category in categories.results"
        :key="category.slug"
        :to="`/category/${category.slug}`"
        class="block p-6 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg hover:shadow-lg transition-shadow"
      >
        <div
          v-if="category.image"
          class="mb-4"
        >
          <!-- provider="cloudflare" disabled: absolute media URLs -->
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
          {{ category.articleCount }} {{ category.articleCount === 1 ? 'article' : 'articles' }}
        </p>
      </NuxtLink>
      <div class="mt-8 flex justify-center md:col-span-2 lg:col-span-3">
        <NuxtLink
          to="/category/archived"
          class="inline-flex items-center border border-neutral-200 bg-white px-4 py-2 text-sm text-neutral-700 transition-colors hover:border-accent hover:text-accent dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-accent dark:hover:text-accent"
        >
          अभिलेख क्याटेगरी हेर्नुहोस्
        </NuxtLink>
      </div>
    </div>

    <div
      v-if="categories?.pagination && categories.pagination.pages > 1"
      class="mt-8"
    >
      <SitePagination :pagination="categories.pagination" />
    </div>

    <div
      v-else-if="!categories?.results?.length"
      class="text-center py-12"
    >
      <p class="text-neutral-500 dark:text-neutral-400">
        No categories found.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouteQuery } from '@vueuse/router'

const page = useRouteQuery('page', 1, { transform: Number })

const { data: categories, error } = await useFetch('/api/category', {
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
  title: 'Categories',
  description: 'Browse articles by category',
})
</script>
