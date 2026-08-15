<template>
  <div class="main">
    <header class="mb-8">
      <h1 class="heading">
        लेखक
      </h1>
      <p
        v-if="authors && authors.length > 0"
        class="subheading"
      >
      हाम्रा लेखकहरूसँग परिचित हुनुहोस्
      </p>
    </header>

    <div
      v-if="authors && authors.length > 0"
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      <NuxtLink
        v-for="author in authors"
        :key="author.slug"
        :to="`/author/${author.slug}`"
        class="block p-6 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg hover:shadow-lg transition-shadow"
      >
        <div class="flex items-center gap-4 mb-4">
          <div
            v-if="author.image"
            class="w-16 h-16 shrink-0"
          >
            <!-- provider="cloudflare" disabled: absolute media URLs -->
            <NuxtImg
              :src="author.image"
              :alt="author.name"
              class="w-full h-full object-cover rounded-full"
              width="96"
              height="96"
              loading="lazy"
            />
          </div>
          <div
            v-else
            class="w-16 h-16 shrink-0 bg-neutral-200 dark:bg-neutral-700 rounded-full flex items-center justify-center"
          >
            <UIcon
              name="lucide:user"
              class="w-8 h-8 text-neutral-400"
            />
          </div>
          <div>
            <h2 class="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
              {{ author.name }}
            </h2>
            <p class="text-sm text-neutral-500 dark:text-neutral-400">
              {{ author.articleCount }} लेख
            </p>
          </div>
        </div>
        <p
          v-if="author.description"
          class="text-neutral-600 dark:text-neutral-400 line-clamp-2"
        >
          {{ author.description }}
        </p>
      </NuxtLink>
    </div>

    <div
      v-else
      class="text-center py-12"
    >
      <p class="text-neutral-500 dark:text-neutral-400">
        कुनै लेखक भेटिएन।
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
const mirrorDocumentCache = useMirroredDocumentCache()
const { data: authors, error } = await useFetch('/api/author', {
  onResponse: ({ response }) => mirrorDocumentCache(response),
})

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

applyPageSeo({
  title: 'लेखक',
  description: 'हाम्रा लेखकहरूसँग परिचित हुनुहोस् र उनीहरूका लेखहरू हेर्नुहोस्',
  jsonLdType: 'CollectionPage',
})
</script>
