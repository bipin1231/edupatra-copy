<template>
  <section class="mt-14">
    <div
      v-if="items.length"
      class="flex flex-col gap-8"
    >
      <RelatedArticleCard
        v-for="a in items"
        :key="a.slug"
        :article="a"
      />
    </div>

    <div
      v-else-if="loading"
      class="text-center py-10 text-sm text-neutral-500 dark:text-neutral-400"
    >
      Loading related…
    </div>

    <!-- <div
      v-else
      class="text-center py-10 text-sm text-neutral-500 dark:text-neutral-400"
    >
      No related articles found.
    </div> -->

    <div
      v-if="items.length && loading"
      class="text-center py-4 text-xs text-neutral-500 dark:text-neutral-400"
    >
      Loading more…
    </div>

    <!-- Trigger: when this enters the viewport, we fetch the next page. -->
    <div
      ref="sentinelRef"
      class="h-1"
      aria-hidden="true"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import { useInfiniteApiPagination } from '../composables/useInfiniteApiPagination'
import { peekRelatedArticlesPage1Cache } from '../composables/useRelatedArticlesPage1Cache'

type RelatedArticle = {
  slug: string
  title: string
  publishedAt: string | null
  headerImage: string | null
  featureImage: string | null
  contentPreview: string | null
}

const props = defineProps<{
  articleSlug: string
}>()

const url = computed(() => (props.articleSlug ? `/api/article/${props.articleSlug}/related` : null))

const {
  items,
  loading,
  error,
  hasMore,
  loadNext,
} = useInfiniteApiPagination<RelatedArticle>(url, {
  immediate: false,
  getSeededFirstPage: () => peekRelatedArticlesPage1Cache<RelatedArticle>(props.articleSlug),
})

const sentinelRef = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null

onMounted(() => {
  if (!sentinelRef.value)
    return

  observer = new IntersectionObserver(async (entries) => {
    const first = entries[0]
    if (!first?.isIntersecting)
      return

    if (!hasMore.value)
      return
    if (error.value)
      return

    await loadNext()
  }, {
    rootMargin: '400px',
  })

  observer.observe(sentinelRef.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
})
</script>
