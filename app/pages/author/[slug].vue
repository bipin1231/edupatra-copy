<template>
  <div class="main">
    <header class="mb-8">
      <NuxtLink
        to="/author"
        class="inline-flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400 hover:text-accent mb-4 transition-colors"
      >
        <UIcon
          name="lucide:chevron-left"
          class="w-4 h-4"
        />
        Back to Authors
      </NuxtLink>
      <h1 class="heading mb-1">
        {{ obj?.name }}
      </h1>
      <div class="flex flex-col md:flex-row gap-6 items-start md:items-center">
        <div
          v-if="obj?.image"
          class="w-48 h-48 shrink-0"
        >
          <!-- provider="cloudflare" disabled: absolute media URLs -->
          <NuxtImg
            :src="obj.image"
            :alt="obj.name"
            class="w-full h-full object-cover rounded-xl shadow-md"
            width="300"
            height="300"
            loading="lazy"
          />
        </div>
        <div>
          <p
            v-if="obj?.description"
            class="text-md text-neutral-600 dark:text-neutral-400 whitespace-pre-line"
          >
            {{ obj.description }}
          </p>
        </div>
      </div>
    </header>

    <div class="mt-8">
      <SocialShare
        :title="`Articles by ${obj?.name}`"
        :description="`Articles by ${obj?.name} on ${siteName}`"
      />
    </div>

    <!-- Articles List -->
    <h2 class="text-2xl font-bold text-neutral-900 dark:text-neutral-100 my-6">
      Articles by {{ obj?.name }}
    </h2>

    <div
      v-if="obj?.articles?.results && obj.articles.results.length > 0"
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
      class="text-center py-12 bg-neutral-50 dark:bg-neutral-900 rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800"
    >
      <p class="text-neutral-500 dark:text-neutral-400">
        No articles found for this author.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouteQuery } from '@vueuse/router'

const appConfig = useAppConfig()
const siteName = appConfig.siteName
const route = useRoute()
const slug = route.params.slug as string

const page = useRouteQuery('page', '1', { transform: Number })
const { data: obj, error } = await useFetch(`/api/author/${slug}`, {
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
  description: obj.value?.description || `Articles by ${obj.value?.name}`,
})
</script>
