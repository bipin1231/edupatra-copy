<template>
  <div class="main max-w-6xl mx-auto">
    <header class="mb-6">
      <h1 class="heading mb-2">
        अभिलेख
      </h1>
      <p class="max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
        मिति, वर्ष र खोजमार्फत पुराना लेख र सामग्री खोज्नुहोस्।
      </p>
    </header>

    <section
      v-if="archivedCategories?.results?.length"
      class="mb-12"
    >
      <div class="mb-4 flex items-baseline justify-between gap-3">
        <h2 class="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
          अभिलेख क्याटेगरी
        </h2>
        <NuxtLink
          to="/category/archived"
          class="text-sm font-medium text-accent hover:underline"
        >
          सबै हेर्नुहोस् →
        </NuxtLink>
      </div>
      <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <li
          v-for="category in archivedCategories.results"
          :key="category.slug"
        >
          <NuxtLink
            :to="`/category/${category.slug}`"
            class="block border border-neutral-200 bg-white p-5 transition-colors hover:border-accent dark:border-neutral-700 dark:bg-neutral-900"
          >
            <div
              v-if="category.image"
              class="mb-3"
            >
              <NuxtImg
                :src="category.image"
                :alt="category.name"
                class="aspect-video w-full object-cover"
                width="360"
                height="200"
                loading="lazy"
              />
            </div>
            <h3 class="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              {{ category.name }}
            </h3>
            <p
              v-if="category.description"
              class="mt-1 line-clamp-2 text-sm text-neutral-600 dark:text-neutral-400"
            >
              {{ category.description }}
            </p>
            <p class="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
              {{ category.articleCount }} लेख
            </p>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <section class="mb-12">
      <form
        class="archive-search border border-neutral-200 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900 sm:p-5"
        @submit.prevent="searchArchive"
      >
        <div class="grid gap-3 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)_auto] sm:items-end sm:gap-4">
          <div class="flex min-w-0 flex-col gap-1.5">
            <label
              id="archive-date-range-label"
              class="text-xs font-medium tracking-wide text-neutral-600 uppercase dark:text-neutral-400"
            >मिति दायरा</label>
            <div
              class="archive-date-range min-w-0"
              aria-labelledby="archive-date-range-label"
            >
              <DateRangePicker
                v-model="dateLookupRange"
                mode="string"
                placeholder="सुरु - अन्त्य मिति"
                button-variant="outline"
                block
              />
            </div>
          </div>

          <div class="flex min-w-0 flex-col gap-1.5">
            <label
              for="archive-search"
              class="text-xs font-medium tracking-wide text-neutral-600 uppercase dark:text-neutral-400"
            >शीर्षक खोज</label>
            <div class="relative min-w-0">
              <UIcon
                name="lucide:search"
                class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400"
              />
              <input
                id="archive-search"
                v-model="articleSearchInput"
                type="search"
                placeholder="परीक्षा, शिक्षक..."
                class="h-10 w-full border border-neutral-300 bg-white pr-3 pl-9 text-sm text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-neutral-500 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-neutral-400"
              >
            </div>
          </div>

          <button
            type="submit"
            class="inline-flex h-10 items-center justify-center gap-2 bg-neutral-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            <UIcon
              name="lucide:search"
              class="size-4"
            />
            खोज्नुहोस्
          </button>
        </div>

        <p
          v-if="searchError"
          class="mt-3 text-xs text-red-600 dark:text-red-400"
          role="alert"
        >
          {{ searchError }}
        </p>
      </form>

      <div
        v-if="overview?.recentArticles?.length"
        class="mt-8"
      >
        <div class="mb-4 flex items-baseline justify-between gap-3">
          <h2 class="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
            हालैका लेख
          </h2>
          <NuxtLink
            to="/article"
            class="text-sm font-medium text-accent hover:underline"
          >
            सबै हेर्नुहोस् →
          </NuxtLink>
        </div>
        <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <li
            v-for="item in overview.recentArticles"
            :key="item.slug"
          >
            <ArticleCard :obj="item" />
          </li>
        </ul>
      </div>

      <div class="mt-6 grid gap-3 sm:grid-cols-2">
        <NuxtLink
          to="/article"
          class="inline-flex items-center justify-center border border-neutral-300 bg-white px-5 py-3 text-sm font-semibold text-neutral-900 hover:border-accent hover:text-accent dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100"
        >
          सबै लेख हेर्नुहोस्
        </NuxtLink>
        <NuxtLink
          to="/notice"
          class="inline-flex items-center justify-center border border-neutral-300 bg-white px-5 py-3 text-sm font-semibold text-neutral-900 hover:border-accent hover:text-accent dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100"
        >
          सूचना पाटी
        </NuxtLink>
      </div>
    </section>

    <section class="mb-10">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 class="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
          कार्टून
        </h2>
        <NuxtLink
          to="/cartoon"
          class="text-sm font-medium text-accent hover:underline"
        >
          सबै कार्टून →
        </NuxtLink>
      </div>
      <div class="grid grid-cols-2 gap-4 md:grid-cols-4">
        <NuxtLink
          v-for="cartoon in cartoonStrip"
          :key="cartoon.slug"
          :to="`/cartoon/${cartoon.slug}`"
          class="block overflow-hidden border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900"
        >
          <NuxtImg
            :src="cartoon.thumb"
            :alt="cartoon.title"
            class="aspect-600/441 w-full object-cover"
            width="300"
            height="220"
            loading="lazy"
          />
        </NuxtLink>
      </div>
    </section>

    <footer class="border border-neutral-200 bg-neutral-50/70 px-3 py-3 dark:border-neutral-700 dark:bg-neutral-900/50">
      <p class="mb-2 text-[11px] font-medium tracking-wide text-neutral-500 uppercase dark:text-neutral-400">
        थप खोजी
      </p>
      <nav class="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <NuxtLink
          to="/notice"
          class="group inline-flex items-center justify-between gap-1 border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-800 transition-colors hover:border-accent hover:text-accent dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
        >
          <span>सूचना</span>
          <span class="text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-accent">→</span>
        </NuxtLink>
        <NuxtLink
          to="/category"
          class="group inline-flex items-center justify-between gap-1 border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-800 transition-colors hover:border-accent hover:text-accent dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
        >
          <span>क्याटेगरी</span>
          <span class="text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-accent">→</span>
        </NuxtLink>

        <NuxtLink
          to="/article"
          class="group inline-flex items-center justify-between gap-1 border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-800 transition-colors hover:border-accent hover:text-accent dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
        >
          <span>सबै लेख</span>
          <span class="text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-accent">→</span>
        </NuxtLink>
      </nav>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { listCartoons } from '~/data/cartoons'

type OverviewArticle = {
  title: string
  slug: string
  excerpt: string | null
  featureImage: string | null
  publishedAt: string | Date | null
}

type OverviewResponse = {
  recentArticles: OverviewArticle[]
  articlesFiveYearsAgo: {
    targetDate: string
    matchedDate: string | null
    items: OverviewArticle[]
  }
}

const [{ data: overview, error }, { data: archivedCategories, error: archivedCategoriesError }] = await Promise.all([
  useFetch<OverviewResponse>('/api/archive/overview'),
  useFetch('/api/category', {
    query: { archived: true, page: 1, size: 15 },
  }),
])

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

if (archivedCategoriesError.value) {
  showError({
    statusCode: archivedCategoriesError.value.statusCode,
    statusMessage: archivedCategoriesError.value.statusMessage,
  })
}

const dateLookupRange = ref<string | undefined>()
const searchError = ref('')
const articleSearchInput = ref('')

const cartoonStrip = listCartoons().slice(0, 4)

function searchArchive() {
  searchError.value = ''
  const query: Record<string, string> = { page: '1' }
  const search = articleSearchInput.value.trim()
  const range = typeof dateLookupRange.value === 'string' ? dateLookupRange.value : ''
  const [from, to] = range.split(',')
  const hasDateRange = !!from && !!to && /^\d{4}-\d{2}-\d{2}$/.test(from) && /^\d{4}-\d{2}-\d{2}$/.test(to)

  if (hasDateRange) {
    query.from = from
    query.to = to
  }
  if (search)
    query.q = search

  if (!hasDateRange && !search) {
    searchError.value = 'मिति दायरा वा शीर्षक खोज छान्नुहोस्।'
    return
  }

  navigateTo({ path: '/article', query })
}

useSeoMeta({
  title: 'अभिलेख',
  description: 'मिति, वर्ष र खोजमार्फत Edupatra का पुराना लेख र सामग्री खोज्नुहोस्',
})
</script>

<style scoped>
.archive-date-range :deep(button) {
  height: 2.5rem;
  border-radius: 0;
}
</style>
