<template>
  <div class="main">
    <form
      class="min-w-0 w-98 shrink-0"
      @submit.prevent="handleSearch"
    >
      <div class="relative w-full">
        <input
          id="site-search-body-input"
          v-model="searchQuery"
          autofocus
          type="search"
          placeholder="Enter your search term ..."
          enterkeyhint="search"
          autocomplete="off"
          class="w-full border border-neutral-200 bg-white py-2 pl-10 pr-3 text-sm text-neutral-900 placeholder-neutral-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-accent dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder-neutral-400"
        >
        <UIcon
          name="lucide:search"
          class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400"
        />
      </div>
    </form>

    <div class="min-h-[500px] -m-4 lg:-m-6">
      <div
        class="gcse-searchresults-only"
        data-gname="custom_results"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
const { public: { googleCseId } } = useRuntimeConfig()

const route = useRoute()
const router = useRouter()

const searchQuery = ref((route.query.q as string) || '')

const handleSearch = () => {
  const trimmedQuery = searchQuery.value.trim()
  router.push(
    trimmedQuery
      ? { path: '/search', query: { q: trimmedQuery } }
      : { path: '/search' },
  )
}

watch(
  () => route.query.q,
  (newQuery) => {
    searchQuery.value = (newQuery as string) || ''

    const g = (window as any).google
    if (g?.search?.cse?.element) {
      const searchElement = g.search.cse.element.getElement('custom_results')

      if (searchElement) {
        if (newQuery) {
          searchElement.execute(newQuery as string)
        }
        else {
          searchElement.clearAllResults()
        }
      }
    }
  },
)

onMounted(() => {
  void nextTick(() => {
    setTimeout(() => {
      document.getElementById('site-search-body-input')?.focus()
    }, 100)
  })
})

useHead({
  script: [
    {
      src: `https://cse.google.com/cse.js?cx=${googleCseId}`,
      async: true,
      defer: true,
    },
  ],
})

useSeoMeta({
  title: 'Search',
  description: 'Search our articles',
})
</script>
