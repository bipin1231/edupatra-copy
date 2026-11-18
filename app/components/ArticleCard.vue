<template>
  <NuxtLink
    :to="`/news/${obj.slug}`"
    class="block group h-full"
  >
    <div class="h-full flex flex-col bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
      <!-- Featured Image -->
      <div
        v-if="obj.featureImage || obj.title"
        class="relative aspect-video w-full shrink-0 overflow-hidden bg-neutral-100 dark:bg-neutral-900"
      >
        <NuxtImg
          v-if="obj.featureImage"
          :src="obj.featureImage"
          :alt="obj.title"
          class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          width="700"
          height="400"
          fit="cover"
          format="auto"
          loading="lazy"
        />
        <img
          v-else
          :src="articleThumb(obj.title)"
          :alt="obj.title"
          class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          width="700"
          height="400"
          loading="lazy"
        >
        <div
          v-if="obj.featureImage && obj.hasFeaturedContent"
          class="pointer-events-none absolute inset-0 flex items-center justify-center bg-neutral-950/30"
          aria-hidden="true"
        >
          <UIcon
            name="lucide:circle-play"
            class="size-14 text-white drop-shadow-md"
          />
        </div>
      </div>

      <!-- Content -->
      <div class="p-6 flex flex-col flex-1">
        <h3 class="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mb-2 group-hover:text-accent transition-colors">
          {{ obj.title }}
        </h3>

        <p
          v-if="obj.excerpt"
          class="text-neutral-600 dark:text-neutral-400 line-clamp-2"
        >
          {{ obj.excerpt }}
        </p>
        <p
          v-if="obj.byline"
          class="mt-auto pt-3 text-sm font-semibold text-neutral-700 dark:text-neutral-300"
        >
          {{ obj.byline }}
        </p>
      </div>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
interface Article {
  title: string
  slug: string
  excerpt?: string | null
  featureImage?: string | null
  byline?: string | null
  hasFeaturedContent?: boolean
}

defineProps<{
  obj: Article
}>()
</script>
