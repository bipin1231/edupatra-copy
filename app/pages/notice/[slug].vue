<template>
  <article
    v-if="obj"
    class="main"
  >
    <header class="mb-8">
      <h1 class="heading">
        {{ obj.title }}
      </h1>
      <p
        v-if="obj.organization"
        class="text-sm text-neutral-500 dark:text-neutral-400"
      >
        {{ obj.organization.name }}
      </p>
    </header>

    <div
      v-if="obj.thumbnail"
      class="mb-8"
    >
      <!-- provider="cloudflare" disabled: absolute media URLs -->
      <NuxtImg
        :src="obj.thumbnail"
        :alt="obj.title"
        class="max-h-96 w-auto object-contain"
        width="1200"
        height="400"
        loading="lazy"
      />
    </div>

    <!-- eslint-disable vue/no-v-html -->
    <div
      class="prose dark:prose-invert max-w-none"
      v-html="obj.content"
    />
    <!-- eslint-enable vue/no-v-html -->
  </article>
</template>

<script setup lang="ts">
const route = useRoute()
const slug = route.params.slug as string

const mirrorDocumentCache = useMirroredDocumentCache()
const { data: obj, error } = await useFetch(`/api/notice/${slug}`, {
  onResponse: ({ response }) => mirrorDocumentCache(response),
})

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

if (!obj.value) {
  showError({
    statusCode: 404,
    statusMessage: 'Notice not found',
  })
}

applyPageSeo(() => ({
  title: obj.value?.title || 'सूचना',
  description: obj.value?.organization?.name
    ? `${obj.value.title} - ${obj.value.organization.name}`
    : obj.value?.title,
  image: obj.value?.thumbnail,
  jsonLdType: 'WebPage',
}))
</script>
