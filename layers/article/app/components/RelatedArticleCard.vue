<template>
  <article class="border-t border-neutral-200 bg-white pt-8 dark:border-neutral-700 dark:bg-neutral-900">
    <NuxtLink
      :to="`/news/${article.slug}`"
      class="group block"
      aria-label="Open related article"
    >
      <header>
        <h3 class="text-4xl font-bold leading-snug text-neutral-900 transition-colors dark:text-neutral-100">
          {{ article.title }}
        </h3>
        <div
          v-if="article.publishedAt"
          class="mt-2 text-sm font-medium text-neutral-500 transition-colors dark:text-neutral-400"
        >
          <NuxtTime
            :datetime="article.publishedAt"
            date-style="medium"
          />
        </div>
      </header>

      <div class="mt-5">
        <div class="relative overflow-hidden">
          <NuxtImg
            v-if="imageSrc"
            :src="imageSrc"
            :alt="article.title"
            class="max-h-200 w-full object-contain"
            width="1200"
            height="675"
            loading="lazy"
          />
        </div>
      </div>

      <div
        v-if="contentPreviewText"
        class="relative mt-5 max-h-24 overflow-hidden bg-white text-base leading-relaxed text-neutral-600 dark:bg-neutral-900 dark:text-neutral-400"
      >
        <p class="whitespace-pre-line">
          {{ contentPreviewText }}
        </p>

        <!-- Fade out the preview at the bottom for a softer cutoff -->
        <div
          v-if="contentPreviewText"
          class="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-white to-transparent dark:from-neutral-900"
          aria-hidden="true"
        />
      </div>
    </NuxtLink>

    <NuxtLink
      :to="`/news/${article.slug}`"
      class="mt-6 inline-flex w-full items-center justify-center rounded-lg border border-neutral-200 bg-white px-6 py-4 text-sm font-semibold text-neutral-900 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
      aria-label="Continue reading"
    >
      Continue Reading →
    </NuxtLink>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'

type RelatedArticle = {
  slug: string
  title: string
  publishedAt: string | null
  headerImage: string | null
  featureImage: string | null
  contentPreview: string | null
}

const props = withDefaults(
  defineProps<{
    article: RelatedArticle
  }>(),
  {},
)

const imageSrc = computed(() => props.article.headerImage || props.article.featureImage)

function stripHtml(input: string): string {
  // Keep it simple: remove tags, decode a few common entities, and normalize whitespace.
  // 1) Remove complete tags: <...>
  // 2) Remove incomplete tags (truncated before '>'): <...<end>
  //    This is important because the backend returns a substring of HTML.
  const noTags = input
    .replace(/<[^>]*>/g, ' ')
    .replace(/<[^>]*$/g, ' ')

  return noTags
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, '\'')
    .replace(/\s+/g, ' ')
    .trim()
}

const isTruncated = computed(() => {
  const p = props.article.contentPreview?.trim()
  return Boolean(p && p.length === 250)
})

const contentPreviewText = computed(() => {
  const p = props.article.contentPreview
  if (!p)
    return null
  const cleaned = stripHtml(p)
  if (!cleaned)
    return null
  return isTruncated.value ? `${cleaned}...` : cleaned
})
</script>
