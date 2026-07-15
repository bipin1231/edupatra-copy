<script setup lang="ts">
interface Article {
  slug: string
  title: string
  featureImage: string | null
  publishedAt: string | number | null
  categorySlug: string
  categoryName: string
}

defineProps<{ obj: Article | null }>()
</script>

<template>
  <section
    v-if="obj"
    class="mb-12"
  >
    <div class="bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg overflow-hidden">
      <div class="flex flex-col lg:flex-row p-2">
        <!-- Text Content LEFT -->
        <div class="p-4 md:p-8 flex flex-col flex-1 order-2 lg:order-1">
          <div class="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400 mb-3">
            <NuxtLink
              v-if="obj.categorySlug"
              :to="`/category/${obj.categorySlug}`"
              class="hover:text-accent transition-colors"
            >
              {{ obj.categoryName }}
            </NuxtLink>
            <span
              v-if="obj.categorySlug && obj.publishedAt"
              class="text-neutral-300 dark:text-neutral-600"
            >•</span>
            <NuxtTime
              v-if="obj.publishedAt"
              :datetime="obj.publishedAt"
              date-style="medium"
            />
          </div>

          <NuxtLink
            :to="`/news/${obj.slug}`"
            class="text-3xl md:text-4xl font-bold text-neutral-900 dark:text-neutral-100 hover:text-accent transition-colors"
          >
            {{ obj.title }}
          </NuxtLink>

          <div class="mt-6">
            <NuxtLink
              :to="`/news/${obj.slug}`"
              class="inline-flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100 hover:text-accent transition-colors"
            >
              Read article
              <UIcon
                name="lucide:arrow-right"
                class="w-4 h-4"
              />
            </NuxtLink>
          </div>
        </div>

        <!-- Image RIGHT -->
        <div class="flex items-center order-1 mx-auto">
          <NuxtLink
            v-if="obj.featureImage"
            :to="`/news/${obj.slug}`"
            class="block"
            style="min-width: 14rem;"
          >
            <!-- provider="cloudflare" disabled: absolute media URLs -->
            <NuxtImg
              :src="obj.featureImage"
              :alt="obj.title"
              class="max-h-52 object-cover w-full h-full hover:scale-105 transition-transform duration-300"
              width="700"
              height="400"
              loading="lazy"
            />
          </NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>
