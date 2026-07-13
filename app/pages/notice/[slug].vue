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
        v-if="obj.organization_obj"
        class="text-sm text-neutral-500"
      >
        {{ obj.organization_obj.name }}
      </p>
    </header>

    <div
      v-if="obj.thumbnail"
      class="mb-8"
    >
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
import { getPublishedNoticeDetail } from '~~/server/utils/notice/noticePublic'

const route = useRoute()
const slug = route.params.slug as string

const { data: obj, error } = await useAsyncData(
  () => `notice-${slug}`,
  () => getPublishedNoticeDetail(slug),
)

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

useSeoMeta({
  title: () => obj.value?.title || 'Notice',
  description: () => obj.value?.title || '',
})
</script>
