<template>
  <div class="main max-w-6xl mx-auto">
    <header class="mb-6">
      <h1 class="heading mb-2">
        अभिलेख
      </h1>
      <p class="max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
        मिति, वर्ष र खोजमार्फत पुराना समाचार र सामग्री खोज्नुहोस्।
      </p>
    </header>

    <section class="mb-10">
      <div class="rounded-lg border border-neutral-200 bg-neutral-50/80 p-3 dark:border-neutral-700 dark:bg-neutral-900/50 sm:p-4">
        <div class="grid gap-3 sm:grid-cols-2 sm:gap-x-4 sm:gap-y-3 lg:grid-cols-3 lg:items-start lg:gap-x-4">
          <form
            class="flex min-w-0 flex-col gap-1"
            @submit.prevent="goByDate"
          >
            <label
              for="archive-date-lookup"
              class="text-xs font-medium text-neutral-600 dark:text-neutral-400"
            >मितिबाट</label>
            <div class="flex gap-2">
              <input
                id="archive-date-lookup"
                v-model="dateLookupInput"
                type="date"
                class="min-w-0 flex-1 border border-neutral-300 bg-white px-2 py-1.5 text-sm text-neutral-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100"
              >
              <button
                type="submit"
                class="shrink-0 bg-neutral-900 px-3 py-1.5 text-sm font-semibold text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                खोल्नुहोस्
              </button>
            </div>
            <p
              v-if="dateLookupError"
              class="text-xs text-red-600 dark:text-red-400"
            >
              {{ dateLookupError }}
            </p>
          </form>

          <form
            class="flex min-w-0 flex-col gap-1"
            @submit.prevent="goToArticleBrowse"
          >
            <label
              for="archive-search"
              class="text-xs font-medium text-neutral-600 dark:text-neutral-400"
            >शीर्षक खोज</label>
            <div class="flex gap-2">
              <input
                id="archive-search"
                v-model="articleSearchInput"
                type="search"
                placeholder="उदा. परीक्षा"
                class="min-w-0 flex-1 border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100"
              >
              <button
                type="submit"
                class="shrink-0 border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium text-neutral-900 hover:bg-neutral-100 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700"
              >
                खोज्नुहोस्
              </button>
            </div>
          </form>

          <div class="flex min-w-0 flex-col gap-1">
            <label
              for="archive-year"
              class="text-xs font-medium text-neutral-600 dark:text-neutral-400"
            >वर्ष</label>
            <div class="flex gap-2">
              <select
                id="archive-year"
                v-model="articleYear"
                class="min-w-0 flex-1 border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100"
              >
                <option value="">
                  सबै वर्ष
                </option>
                <option
                  v-for="y in availableYears"
                  :key="y"
                  :value="String(y)"
                >
                  {{ y }}
                </option>
              </select>
              <button
                type="button"
                class="shrink-0 border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium text-neutral-900 hover:bg-neutral-100 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700"
                @click="goToArticleBrowse"
              >
                लागू
              </button>
            </div>
          </div>
        </div>
      </div>

      <ul
        v-if="overview?.recentArticles?.length"
        class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <li
          v-for="item in overview.recentArticles"
          :key="item.slug"
        >
          <ArticleCard :obj="item" />
        </li>
      </ul>

      <div class="mt-6 grid gap-3 sm:grid-cols-2">
        <NuxtLink
          to="/article"
          class="inline-flex items-center justify-center border border-neutral-300 bg-white px-5 py-3 text-sm font-semibold text-neutral-900 hover:border-accent hover:text-accent dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100"
        >
          सबै समाचार हेर्नुहोस्
        </NuxtLink>
        <NuxtLink
          to="/notice"
          class="inline-flex items-center justify-center border border-neutral-300 bg-white px-5 py-3 text-sm font-semibold text-neutral-900 hover:border-accent hover:text-accent dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100"
        >
          सूचना पाटी
        </NuxtLink>
      </div>
    </section>

    <section class="mb-10 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-700 dark:bg-neutral-900/50">
      <h2 class="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
        अभिलेख खोज
      </h2>
      <form
        class="mt-4 flex max-w-xl gap-2"
        @submit.prevent="goToArchiveSearch"
      >
        <input
          v-model="archiveSearchInput"
          type="search"
          enterkeyhint="search"
          placeholder="खोज शब्द लेख्नुहोस्..."
          class="min-w-0 flex-1 border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100"
        >
        <button
          type="submit"
          class="bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          खोज्नुहोस्
        </button>
      </form>
    </section>

    <section class="mb-10">
      <h2 class="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
        ५ वर्ष अघि
      </h2>
      <p
        v-if="overview?.articlesFiveYearsAgo?.matchedDate"
        class="mt-1 text-sm text-neutral-500 dark:text-neutral-400"
      >
        {{ overview.articlesFiveYearsAgo.matchedDate }}
        <span v-if="overview.articlesFiveYearsAgo.targetDate !== overview.articlesFiveYearsAgo.matchedDate">
          (लक्ष्य: {{ overview.articlesFiveYearsAgo.targetDate }})
        </span>
      </p>
      <p
        v-else-if="overview?.articlesFiveYearsAgo?.targetDate"
        class="mt-1 text-sm text-neutral-500 dark:text-neutral-400"
      >
        {{ overview.articlesFiveYearsAgo.targetDate }} आसपास
      </p>

      <div
        v-if="overview?.articlesFiveYearsAgo?.items?.length"
        class="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2"
      >
        <ArticleCard
          v-for="article in overview.articlesFiveYearsAgo.items"
          :key="article.slug"
          :obj="article"
        />
      </div>
      <p
        v-else
        class="mt-4 text-sm text-neutral-500 dark:text-neutral-400"
      >
        पाँच वर्ष अघिको समाचार भेटिएन।
      </p>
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

    <footer class="border-t border-neutral-200 pt-4 dark:border-neutral-700">
      <nav class="flex flex-wrap gap-x-6 gap-y-2">
        <NuxtLink
          to="/notice"
          class="inline-flex text-xs font-medium text-accent hover:underline"
        >
          सूचना →
        </NuxtLink>
        <NuxtLink
          to="/cartoon"
          class="inline-flex text-xs font-medium text-accent hover:underline"
        >
          कार्टून →
        </NuxtLink>
        <NuxtLink
          to="/category"
          class="inline-flex text-xs font-medium text-accent hover:underline"
        >
          श्रेणीहरू →
        </NuxtLink>
        <NuxtLink
          to="/category/archived"
          class="inline-flex text-xs font-medium text-accent hover:underline"
        >
          अभिलेख श्रेणीहरू →
        </NuxtLink>
        <NuxtLink
          to="/article"
          class="inline-flex text-xs font-medium text-accent hover:underline"
        >
          सबै समाचार →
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

const { data: overview, error } = await useFetch<OverviewResponse>('/api/archive/overview')

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

const router = useRouter()
const dateLookupInput = ref('')
const dateLookupError = ref('')
const articleSearchInput = ref('')
const articleYear = ref('')
const archiveSearchInput = ref('')

const availableYears: number[] = []
for (let y = new Date().getFullYear(); y >= 2010; y--) {
  availableYears.push(y)
}

const cartoonStrip = listCartoons().slice(0, 4)

function goToArticleBrowse() {
  const query: Record<string, string> = { page: '1' }
  const search = articleSearchInput.value.trim()
  if (search)
    query.q = search
  if (articleYear.value)
    query.year = articleYear.value
  navigateTo({ path: '/article', query })
}

function goToArchiveSearch() {
  const q = archiveSearchInput.value.trim()
  if (!q) {
    navigateTo('/search')
    return
  }
  navigateTo({ path: '/search', query: { q } })
}

async function goByDate() {
  dateLookupError.value = ''
  const d = dateLookupInput.value.trim()
  if (!d) {
    dateLookupError.value = 'मिति छान्नुहोस्।'
    return
  }
  try {
    const res = await $fetch<{ slug: string }>('/api/article/closest', {
      query: { date: d },
    })
    await router.push(`/news/${res.slug}`)
  }
  catch (e: unknown) {
    const err = e as { data?: { statusMessage?: string }, statusMessage?: string }
    dateLookupError.value = err.data?.statusMessage || err.statusMessage || 'त्यस मितिको समाचार भेटिएन।'
  }
}

useSeoMeta({
  title: 'अभिलेख',
  description: 'मिति, वर्ष र खोजमार्फत Edupatra का पुराना समाचार र सामग्री अन्वेषण गर्नुहोस्।',
})
</script>
