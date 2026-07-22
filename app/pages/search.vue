<template>
  <div class="main">
    <form
      class="mb-6 min-w-0 w-full max-w-xl shrink-0"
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
          class="w-full border border-neutral-300 bg-neutral-100 py-2 pl-10 pr-3 text-sm text-neutral-900 placeholder-neutral-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-accent dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder-neutral-400"
        >
        <UIcon
          name="lucide:search"
          class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400"
        />
      </div>
    </form>

    <div class="cse-results min-h-[500px]">
      <div
        class="gcse-searchresults-only"
        data-gname="custom_results"
        data-enableImageSearch="false"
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

applyPageSeo(() => {
  const searchQuery = route.query.q
  return {
    title: typeof searchQuery === 'string' && searchQuery.trim()
      ? `खोज: ${searchQuery.trim()}`
      : 'खोज',
    description: 'Edupatra मा लेख, समाचार र सामग्री खोज्नुहोस्',
    jsonLdType: 'SearchResultsPage',
  }
})
</script>

<style>
/* Unscoped: Google injects CSE markup outside Vue scoped attribute matching */
.cse-results .gsc-control-cse,
.cse-results .gsc-control-cse .gsc-table-result,
.cse-results .gsc-results-wrapper-visible,
.cse-results .gsc-webResult .gsc-result,
.cse-results .gsc-results .gsc-webResult,
.cse-results .gsc-above-wrapper-area,
.cse-results .gsc-result-info,
.cse-results .gsc-orderby,
.cse-results .gsc-selected-option-container,
.cse-results .gsc-option-menu,
.cse-results .gsc-option-menu-item,
.cse-results .gs-webResult,
.cse-results .gsc-thumbnail-inside,
.cse-results .gsc-url-top,
.cse-results .gsc-table-cell-snippet-close {
  background-color: transparent !important;
  border-color: transparent !important;
  box-shadow: none !important;
}

.cse-results .gsc-control-cse {
  padding: 0 !important;
  border: none !important;
}

.cse-results .gsc-webResult .gsc-result,
.cse-results .gsc-results .gsc-webResult {
  border-bottom: 1px solid rgb(229 229 229) !important;
  padding: 1rem 0 !important;
}

.cse-results .gs-title,
.cse-results .gs-title b,
.cse-results .gs-title a,
.cse-results .gs-title a:link,
.cse-results .gs-title a:visited,
.cse-results .gs-title a:hover,
.cse-results .gs-title a:active {
  color: rgb(23 23 23) !important;
  text-decoration: none !important;
}

.cse-results .gs-snippet,
.cse-results .gs-snippet b,
.cse-results .gsc-result-info,
.cse-results .gs-spelling,
.cse-results .gs-spelling a {
  color: rgb(82 82 82) !important;
}

.cse-results .gs-visibleUrl,
.cse-results .gs-visibleUrl-short,
.cse-results .gs-visibleUrl-long {
  color: rgb(115 115 115) !important;
}

.cse-results .gsc-cursor-page,
.cse-results .gsc-cursor-page:hover,
.cse-results .gsc-cursor-current-page {
  color: rgb(23 23 23) !important;
}

.cse-results .gsc-tabsArea,
.cse-results .gsc-tabsAreaInvisible {
  display: none !important;
}

.dark .cse-results .gsc-webResult .gsc-result,
.dark .cse-results .gsc-results .gsc-webResult {
  border-bottom-color: rgb(64 64 64) !important;
}

.dark .cse-results .gs-title,
.dark .cse-results .gs-title b,
.dark .cse-results .gs-title a,
.dark .cse-results .gs-title a:link,
.dark .cse-results .gs-title a:visited,
.dark .cse-results .gs-title a:hover,
.dark .cse-results .gs-title a:active,
.dark .cse-results .gsc-cursor-page,
.dark .cse-results .gsc-cursor-page:hover,
.dark .cse-results .gsc-cursor-current-page {
  color: rgb(245 245 245) !important;
}

.dark .cse-results .gs-snippet,
.dark .cse-results .gs-snippet b,
.dark .cse-results .gsc-result-info,
.dark .cse-results .gs-spelling,
.dark .cse-results .gs-spelling a,
.dark .cse-results .gs-visibleUrl,
.dark .cse-results .gs-visibleUrl-short,
.dark .cse-results .gs-visibleUrl-long {
  color: rgb(163 163 163) !important;
}

.dark .cse-results .gsc-selected-option,
.dark .cse-results .gsc-option-menu-item,
.dark .cse-results .gsc-option-menu-item-highlighted {
  color: rgb(229 229 229) !important;
}
</style>
