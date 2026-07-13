<template>
  <section
    v-if="showSection"
    class="border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900"
    aria-label="Related articles"
  >
    <header class="px-3 py-2">
      <h2 class="font-sans! text-xl! font-bold uppercase tracking-tight text-neutral-800 dark:text-neutral-100 md:text-lg">
        Related
      </h2>
    </header>

    <div class="px-3 pb-3">
      <p
        v-if="pending"
        class="text-xs text-neutral-500 dark:text-neutral-400"
      >
        Loading…
      </p>

      <p
        v-else-if="fetchError"
        class="text-xs text-neutral-600 dark:text-neutral-400"
      >
        Related articles are unavailable.
      </p>

      <p
        v-else-if="!items.length"
        class="text-xs text-neutral-600 dark:text-neutral-400"
      >
        No related articles.
      </p>

      <ul
        v-else
        class="space-y-2"
      >
        <li
          v-for="item in items"
          :key="item.slug"
          class="py-1"
        >
          <NuxtLink
            :to="`/news/${item.slug}`"
            class="group block"
          >
            <p class="text-lg font-semibold leading-snug text-neutral-900 transition-opacity group-hover:opacity-70 dark:text-neutral-100">
              {{ item.title }}
            </p>
            <NuxtTime
              v-if="item.publishedAt"
              :datetime="item.publishedAt"
              date-style="medium"
              class="mt-1 block font-sans text-xs text-neutral-600 dark:text-neutral-400"
            />
          </NuxtLink>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import { setRelatedArticlesPage1Cache } from '../composables/useRelatedArticlesPage1Cache'

type RelatedSidebarArticle = {
  slug: string
  title: string
  publishedAt: string | null
  headerImage: string | null
  featureImage: string | null
  contentPreview: string | null
}

type RelatedSidebarResponse = {
  results: RelatedSidebarArticle[]
  pagination: { page: number, size: number, count: number, pages: number }
}

const props = defineProps<{
  articleSlug: string
}>()

const { data, pending, error, refresh } = await useFetch<RelatedSidebarResponse>(
  () => `/api/article/${props.articleSlug}/related`,
  {
    query: { page: 1 },
    lazy: true,
    immediate: false,
    server: false,
  },
)

const items = computed(() => data.value?.results ?? [])
const fetchError = computed(() => error.value != null)
const showSection = computed(() => pending.value || fetchError.value || items.value.length > 0)

watch(
  () => props.articleSlug,
  () => {
    void refresh()
  },
  { immediate: true },
)

watch(
  data,
  (v) => {
    if (v) setRelatedArticlesPage1Cache(props.articleSlug, v)
  },
  { immediate: true },
)
</script>
