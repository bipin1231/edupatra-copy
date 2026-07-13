<template>
  <NuxtLink
    :to="`/news/${obj.slug}`"
    class="block group h-full"
  >
    <div class="h-full flex flex-col bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
      <!-- Featured Image -->
      <div
        v-if="obj.featureImage"
        class="aspect-video w-full shrink-0 overflow-hidden bg-neutral-100 dark:bg-neutral-900"
      >
        <!-- provider="cloudflare" -->
        <NuxtImg
          :src="obj.featureImage"
          :alt="obj.title"
          class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          width="700"
          height="400"
          loading="lazy"
        />
      </div>

      <!-- Content -->
      <div class="p-6 flex flex-col flex-1">
        <h3 class="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mb-2 group-hover:text-accent transition-colors">
          {{ obj.title }}
        </h3>

        <p
          v-if="obj.excerpt"
          class="text-neutral-600 dark:text-neutral-400 mb-4 line-clamp-2"
        >
          {{ obj.excerpt }}
        </p>

        <div
          v-if="obj.publishedAt"
          class="mt-auto flex items-center text-sm text-neutral-500 dark:text-neutral-400"
        >
          <NuxtTime
            :datetime="obj.publishedAt"
            date-style="medium"
          />
        </div>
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
  publishedAt?: string | number | Date | null
}

defineProps<{
  obj: Article
}>()
</script>
