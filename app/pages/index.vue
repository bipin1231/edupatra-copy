<template>
  <div class="main">
    <LazyAdSlot v-bind="{ slot: 'Home Top' }" class="pb-3 md:pb-6" />

    <!-- Top news -->
    <Featured v-for="article in topNews" :key="article.slug" :obj="article" />

    <!-- Next 6 -->
    <section v-if="nextSix.length > 0" class="mb-14">
      <div class="grid gap-5 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        <ArticleCard
          v-for="article in nextSix"
          :key="article.slug"
          :obj="article"
        />
      </div>
    </section>

    <LazyAdSlot v-bind="{ slot: 'Home Mid 1' }" class="py-4" />

    <!-- विचार -->
    <section v-if="vichar.articles.length > 0" class="mb-14">
      <div class="flex items-baseline justify-between gap-4 mb-4">
        <NuxtLink
          :to="`/category/${vichar.categorySlug}`"
          class="text-2xl font-semibold text-neutral-900 dark:text-neutral-100 hover:text-accent transition-colors"
        >
          {{ vichar.categoryName }}
        </NuxtLink>

        <NuxtLink
          :to="`/category/${vichar.categorySlug}`"
          class="text-sm text-neutral-600 dark:text-neutral-400 hover:text-accent transition-colors min-w-16"
        >
          सबै हेर्नुहोस्
        </NuxtLink>
      </div>

      <div class="grid gap-5 lg:grid-cols-4 sm:grid-cols-1 md:grid-cols-2">
        <ArticleCard
          v-for="article in vichar.articles"
          :key="article.slug"
          :obj="article"
        />
      </div>
    </section>

    <!-- Category sections -->
    <template
      v-for="(group, idx) in categorySections"
      :key="group.categorySlug"
    >
      <LazyAdSlot
        v-if="idx < 3"
        v-bind="{ slot: `Home Mid ${idx + 2}` }"
        class="py-4"
      />

      <section class="mb-14">
        <div
          v-if="group.articles.length > 0"
          class="flex items-baseline justify-between gap-4 mb-4"
        >
          <NuxtLink
            :to="`/category/${group.categorySlug}`"
            class="text-2xl font-semibold text-neutral-900 dark:text-neutral-100 hover:text-accent transition-colors"
          >
            {{ group.categoryName }}
          </NuxtLink>

          <NuxtLink
            :to="`/category/${group.categorySlug}`"
            class="text-sm text-neutral-600 dark:text-neutral-400 hover:text-accent transition-colors min-w-16"
          >
            सबै हेर्नुहोस्
          </NuxtLink>
        </div>

        <div
          v-if="group.articles.length > 0"
          class="grid gap-5 lg:grid-cols-3 sm:grid-cols-1 md:grid-cols-2"
        >
          <ArticleCard
            v-for="article in group.articles"
            :key="article.slug"
            :obj="article"
          />
        </div>
      </section>
    </template>

    <LazyAdSlot v-bind="{ slot: 'Home Bottom' }" class="py-4" />

    <a
      href="mailto:contact@edupatra.com?subject=%E0%A4%B5%E0%A4%BF%E0%A4%9A%E0%A4%BE%E0%A4%B0"
      class="group flex items-center justify-between gap-4 rounded-lg border border-neutral-200 bg-white px-5 py-4 transition-colors hover:bg-brand-50 dark:border-neutral-700 dark:bg-neutral-800 dark:hover:bg-brand-950"
    >
      <span class="flex min-w-0 items-center gap-4">
        <span
          class="grid size-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600 group-hover:bg-white dark:bg-brand-950 dark:text-brand-300 dark:group-hover:bg-brand-900"
        >
          <UIcon name="lucide:mail" class="size-5" />
        </span>
        <span class="min-w-0">
          <span
            class="block text-lg font-semibold text-neutral-900 dark:text-neutral-100"
          >
            विचार पठाउनुहोस्
          </span>
          <span
            class="mt-0.5 block truncate text-sm text-neutral-500 dark:text-neutral-400"
          >
            contact@edupatra.com
          </span>
        </span>
      </span>
      <UIcon
        name="lucide:arrow-right"
        class="size-5 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600 dark:group-hover:text-brand-300"
      />
    </a>

    <div
      v-if="
        topNews.length === 0 &&
        nextSix.length === 0 &&
        vichar.articles.length === 0 &&
        categorySections.every((section) => section.articles.length === 0)
      "
      class="text-center py-12"
    >
      <p class="text-neutral-500 dark:text-neutral-400">कुनै लेख भेटिएन।</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type {
  HomeArticle,
  HomepageArticlesResponse,
} from '#layers/article/server/utils/homepageArticlesData'

const mirrorDocumentCache = useMirroredDocumentCache()
const { data: results, error } = await useFetch<HomepageArticlesResponse>(
  '/api/homepage-articles',
  {
    onResponse: ({ response }) => mirrorDocumentCache(response),
  },
)

const topNews: HomeArticle[] = results.value?.topNews ?? []
const nextSix: HomeArticle[] = results.value?.nextSix ?? []
const vichar = results.value?.vichar ?? {
  categorySlug: 'opinion',
  categoryName: 'विचार',
  articles: [],
}

const HOME_CATEGORY_SECTIONS = [
  { categorySlug: 'school', categoryName: 'विद्यालय' },
  { categorySlug: 'higher-education', categoryName: 'उच्च शिक्षा' },
  { categorySlug: 'teacher', categoryName: 'शिक्षक' },
  { categorySlug: 'miscellaneous', categoryName: 'विविध' },
] as const

const categorySections = HOME_CATEGORY_SECTIONS.map((fallbackSection) => {
  const apiSection = results.value?.categories.find(
    (section) => section.categorySlug === fallbackSection.categorySlug,
  )
  return {
    categorySlug: fallbackSection.categorySlug,
    categoryName: apiSection?.categoryName ?? fallbackSection.categoryName,
    articles: apiSection?.articles ?? [],
  }
})

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

applyPageSeo(() => ({
  title: 'गृहपृष्ठ',
  description: 'Edupatra का ताजा शिक्षा समाचार र लेखहरू',
  image: topNews[0]?.featureImage,
  imageTitle: 'Edupatra का ताजा शिक्षा समाचार र लेखहरू',
  jsonLdType: 'WebSite',
}))
</script>
