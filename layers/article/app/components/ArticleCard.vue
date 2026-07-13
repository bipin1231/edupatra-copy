<template>
  <div
    class="group flex h-full flex-col overflow-hidden border-b border-neutral-200 bg-transparent lg:pb-2 transition-colors dark:border-neutral-700 md:border md:bg-white md:pb-0 md:transition-shadow md:hover:shadow-lg md:dark:bg-neutral-800"
  >
    <NuxtLink
      :to="`/news/${obj.slug}`"
      class="block"
    >
      <div
        v-if="obj.featureImage"
        class="relative aspect-video w-full shrink-0 overflow-hidden bg-neutral-100 dark:bg-neutral-900"
      >
        <NuxtImg
          :src="obj.featureImage"
          :alt="obj.title"
          class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          width="700"
          height="400"
          :preload="preloadImage"
          :loading="preloadImage ? 'eager' : 'lazy'"
          :fetchpriority="preloadImage ? 'high' : undefined"
        />
        <div
          v-if="obj.hasFeaturedContent"
          class="pointer-events-none absolute inset-0 flex items-center justify-center bg-neutral-950/30"
          aria-hidden="true"
        >
          <UIcon
            name="lucide:circle-play"
            class="size-14 text-white drop-shadow-md sm:size-16"
          />
        </div>
      </div>
      <div
        v-else
        class="box-border flex aspect-video w-full shrink-0 items-center justify-center overflow-hidden bg-neutral-100 dark:bg-neutral-900 md:border md:border-neutral-200 md:dark:border-neutral-700"
      >
        <img
          :src="logoSrc"
          :alt="logoAlt"
          class="h-16 w-auto max-w-[65%] object-contain grayscale sm:h-20"
        >
      </div>
    </NuxtLink>

    <div class="flex flex-1 flex-col py-4 md:p-6 font-sans">
      <NuxtLink
        v-if="showCategory && category"
        :to="`/category/${category.slug}`"
        class="mb-1 inline-flex text-sm text-neutral-600 transition-opacity hover:opacity-70 dark:text-neutral-400 uppercase"
        data-disable-active-color
      >
        {{ category.name }}
      </NuxtLink>

      <NuxtLink
        :to="`/news/${obj.slug}`"
        class="group/article block"
      >
        <h3 class="mb-2 text-2xl font-semibold text-neutral-900 transition-opacity group-hover/article:opacity-70 dark:text-neutral-100">
          {{ obj.title }}
        </h3>

        <p
          v-if="obj.excerpt"
          class="mb-4 line-clamp-2 text-neutral-600 dark:text-neutral-400 font-sans"
        >
          {{ obj.excerpt }}
        </p>
      </NuxtLink>

      <div class="mt-auto flex flex-col gap-2">
        <p
          v-if="obj.byline"
          class="text-sm font-semibold text-neutral-700 dark:text-neutral-300"
        >
          {{ obj.byline }}
        </p>
        <div
          v-if="obj.publishedAt"
          class="flex items-center text-sm text-neutral-500 dark:text-neutral-400"
        >
          <NuxtTime
            :datetime="obj.publishedAt"
            date-style="medium"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const logoSrc = '/brand/nepali-times.png'
const logoAlt = 'Nepali Times'

interface Article {
  title: string
  slug: string
  excerpt?: string | null
  featureImage?: string | null
  publishedAt?: string | number | Date | null
  categorySlug?: string | null
  categoryName?: string | null
  subcategorySlug?: string | null
  subcategoryName?: string | null
  byline?: string | null
  // authorName?: string | null
  /** Multimedia article with non-empty feature content — show play on thumbnail. */
  hasFeaturedContent?: boolean
}

const props = withDefaults(
  defineProps<{
    obj: Article
    defaultCategory?: { name: string, slug: string }
    showCategory?: boolean
    /** First above-the-fold card: eager load + preload for LCP. */
    preloadImage?: boolean
  }>(),
  {
    showCategory: true,
    preloadImage: false,
  },
)

const category = computed(() => {
  // Use subcategoryName and subcategorySlug if both exist
  if (props.obj.subcategoryName && props.obj.subcategorySlug) {
    return {
      name: props.obj.subcategoryName,
      slug: props.obj.subcategorySlug,
    }
  }
  // Otherwise, use obj.categoryName and obj.categorySlug if both exist
  if (props.obj.categoryName && props.obj.categorySlug) {
    return {
      name: props.obj.categoryName,
      slug: props.obj.categorySlug,
    }
  }
  // Otherwise, fallback to defaultCategory if present
  if (props.defaultCategory) {
    return props.defaultCategory
  }
  // Otherwise, return null
  return null
})

// const byline = computed(() => {
//   const b = props.obj.byline?.trim()
//   if (b)
//     return b
//   return props.obj.authorName?.trim() || null
// })
</script>
