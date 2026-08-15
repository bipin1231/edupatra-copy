<template>
  <div class="main">
    <header class="mb-8">
      <h1 class="heading">
        ट्याग
      </h1>
      <p
        v-if="tags && tags.length > 0"
        class="subheading"
      >
        ट्यागमार्फत विषय खोज्नुहोस्
      </p>
    </header>

    <div
      v-if="tags && tags.length > 0"
      class="flex flex-wrap gap-4"
    >
      <NuxtLink
        v-for="tag in tags"
        :key="tag.slug"
        :to="`/tag/${tag.slug}`"
        class="inline-flex items-center px-4 py-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-full hover:border-accent dark:hover:border-accent transition-colors"
      >
        <span class="text-neutral-900 dark:text-neutral-100 font-medium">
          {{ tag.name }}
        </span>
        <span class="ml-2 px-1.5 py-0.5 text-xs bg-neutral-100 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400 rounded-full">
          {{ tag.articleCount }}
        </span>
      </NuxtLink>
    </div>

    <div
      v-else
      class="text-center py-12"
    >
      <p class="text-neutral-500 dark:text-neutral-400">
        कुनै ट्याग भेटिएन।
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
const mirrorDocumentCache = useMirroredDocumentCache()
const { data: tags, error } = await useFetch('/api/tag', {
  onResponse: ({ response }) => mirrorDocumentCache(response),
})

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

applyPageSeo({
  title: 'ट्याग',
  description: 'ट्याग र विषयअनुसार लेख खोज्नुहोस्',
  jsonLdType: 'CollectionPage',
})
</script>
