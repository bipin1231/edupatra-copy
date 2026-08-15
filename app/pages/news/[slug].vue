<template>
  <article
    v-if="obj"
    class="main"
  >
    <!-- Header -->
    <header class="mb-8">
      <LazyAdSlot
        v-bind="{ slot: 'Article Pre' }"
        class="mb-0"
      />
      <h1 class="heading">
        {{ obj.title }}
      </h1>
      <!-- <p
        v-if="obj.subtitle"
        class="text-xl text-neutral-600 mb-4"
      >
        {{ obj.subtitle }}
      </p> -->
      <!-- Authors with Date -->
      <div
        v-if="obj.authors && obj.authors.length > 0"
        class="mb-4 flex flex-wrap gap-4"
      >
        <NuxtLink
          v-for="author in obj.authors"
          :key="author.slug"
          :to="`/author/${author.slug}`"
          class="flex items-center gap-3 bg-neutral-100 dark:bg-neutral-700 px-4 py-3 rounded-lg"
        >
          <!-- provider="cloudflare" disabled: absolute media URLs -->
          <NuxtImg
            v-if="author.image"
            :src="author.image"
            :alt="author.name"
            class="w-12 h-12 rounded-full object-cover"
            width="96"
            height="96"
            loading="lazy"
          />
          <div class="flex flex-col">
            <span class="text-sm font-semibold text-neutral-900 dark:text-neutral-100 uppercase">
              {{ author.name }}
            </span>
            <BsTime
              v-if="obj.publishedAt"
              :datetime="obj.publishedAt"
              class="text-xs text-neutral-500 dark:text-neutral-400"
            />
          </div>
        </NuxtLink>
      </div>
      <div
        v-else-if="obj.publishedAt"
        class="mb-4"
      >
        <BsTime
          :datetime="obj.publishedAt"
          class="text-sm text-neutral-500 dark:text-neutral-400"
        />
      </div>
    </header>

    <!-- Featured Image -->
    <div
      v-if="obj.featureImage"
      class="mb-8"
    >
      <!-- provider="cloudflare" disabled: absolute media URLs -->
      <NuxtImg
        :src="obj.featureImage"
        :alt="obj.title"
        class="max-h-96 w-auto object-contain"
        width="1200"
        height="400"
        loading="lazy"
      />
    </div>

    <LazyAdSlot
      v-if="obj.featureImage"
      v-bind="{ slot: 'Article Top' }"
      class="mb-8"
    />

    <!-- eslint-disable vue/no-v-html -->
    <div
      class="prose dark:prose-invert max-w-none mb-8"
      v-html="obj.content"
    />
    <!-- eslint-enable vue/no-v-html -->

    <!-- Tags and Categories -->
    <footer class="border-t border-neutral-200 dark:border-neutral-700 pt-6 mt-8">
      <!-- Last Updated -->
      <div
        v-if="obj.updatedAt && obj.publishedAt && new Date(obj.updatedAt).getDate() !== new Date(obj.publishedAt).getDate()"
        class="mb-4 text-sm text-neutral-500 dark:text-neutral-400"
      >
      पछिल्लो अपडेट:
        <BsTime
          :datetime="obj.updatedAt"
          class="text-sm text-neutral-500 dark:text-neutral-400"
        />
      </div>
      <!-- Categories -->
      <div
        v-if="obj.categories && obj.categories.length > 0"
        class="mb-4"
      >
        <span class="text-sm font-medium text-neutral-600 dark:text-neutral-400 mr-2">क्याटेगरी:</span>
        <div class="inline-flex flex-wrap gap-2">
          <NuxtLink
            v-for="category in obj.categories"
            :key="category.slug"
            :to="`/category/${category.slug}`"
            class="text-sm text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100 underline"
          >
            {{ category.name }}
          </NuxtLink>
        </div>
      </div>

      <!-- Tags -->
      <div
        v-if="obj.tags && obj.tags.length > 0"
        class="mb-4"
      >
        <span class="text-sm font-medium text-neutral-600 dark:text-neutral-400 mr-2">ट्याग:</span>
        <div class="inline-flex flex-wrap gap-2">
          <NuxtLink
            v-for="tag in obj.tags"
            :key="tag.slug"
            :to="`/tag/${tag.slug}`"
            class="text-sm text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100 underline"
          >
            {{ tag.name }}
          </NuxtLink>
        </div>
      </div>

      <!-- Social Share -->
      <SocialShare
        :title="obj.title"
        :description="`'${obj.title}' by ${obj.authors.map(author => author.name).join(', ')} on ${siteName}`"
      />
    </footer>
  </article>
</template>

<script setup lang="ts">
const slug = useRoute().params.slug as string
const mirrorDocumentCache = useMirroredDocumentCache()
const { data: obj, error } = await useFetch(`/api/article/${slug}`, {
  onResponse: ({ response }) => mirrorDocumentCache(response),
})
const appConfig = useAppConfig()
const siteName = appConfig.siteName
if (error.value) {
  showError({ statusCode: error.value.statusCode, statusMessage: error.value.statusMessage })
}

applyPageSeo(() => ({
  title: obj.value?.title,
  description: obj.value?.excerpt || obj.value?.subtitle || obj.value?.title,
  image: obj.value?.featureImage || obj.value?.headerImage,
  ogType: 'article',
}))
useArticleJsonLd(() => obj.value, slug)
</script>
