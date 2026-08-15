<template>
  <div class="main notice-board">
    <h1 class="mb-7 text-[1.75rem] font-bold leading-tight text-neutral-800 dark:text-neutral-100">
      सूचना पाटी
    </h1>

    <div
      v-if="data?.results?.length"
      class="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-x-6"
    >
      <NuxtLink
        v-for="notice in data.results"
        :key="notice.slug"
        :to="`/notice/${notice.slug}`"
        class="flex min-h-[11.5rem] flex-col rounded-sm bg-white px-6 py-7 shadow-sm transition-shadow hover:shadow-md dark:bg-neutral-800 dark:shadow-none dark:ring-1 dark:ring-neutral-700 dark:hover:ring-neutral-600"
      >
        <h2 class="mb-3 text-lg font-bold leading-snug text-neutral-800 dark:text-neutral-100">
          {{ notice.title }}
        </h2>

        <p
          v-if="notice.organization?.name"
          class="text-[0.9375rem] leading-normal text-neutral-500 dark:text-neutral-400"
        >
          {{ notice.organization.name }}
        </p>

        <p
          v-if="notice.bsDate"
          class="mt-auto pt-8 text-sm leading-snug text-neutral-400 dark:text-neutral-500"
        >
          {{ notice.bsDate }}
        </p>
      </NuxtLink>
    </div>

    <div
      v-else-if="!pending"
      class="py-12 text-center text-neutral-500 dark:text-neutral-400"
    >
      <p>कुनै सूचना फेला परेन।</p>
    </div>

    <div
      v-if="data?.pagination && data.pagination.pages > 1"
      class="mt-12"
    >
      <SitePagination :pagination="data.pagination" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouteQuery } from '@vueuse/router'

const page = useRouteQuery('page', 1, { transform: Number })

const mirrorDocumentCache = useMirroredDocumentCache()
const { data, error, pending } = await useFetch('/api/notice', {
  query: computed(() => ({ page: page.value })),
  onResponse: ({ response }) => mirrorDocumentCache(response),
})

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

applyPageSeo({
  title: 'सूचना पाटी',
  description: 'शिक्षासम्बन्धी सूचना, विज्ञापन र आधिकारिक जानकारी',
  jsonLdType: 'CollectionPage',
})
</script>
