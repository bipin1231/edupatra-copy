<script setup lang="ts">
import { useRouteQuery } from '@vueuse/router'
import { computed } from 'vue'

const props = defineProps<{
  pagination: {
    count: number
    size: number
    page: number
    pages: number
  }
}>()

const route = useRoute()
const router = useRouter()

const page = useRouteQuery('page', 1, { route, router, transform: Number })

const displayedPages = computed(() => {
  const total = props.pagination.pages
  const current = page.value
  const delta = 2

  const range = []
  const rangeWithDots = []
  let l

  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
      range.push(i)
    }
  }

  for (const i of range) {
    if (l) {
      if (i - l === 2) {
        rangeWithDots.push(l + 1)
      }
      else if (i - l !== 1) {
        rangeWithDots.push('...')
      }
    }
    rangeWithDots.push(i)
    l = i
  }

  return rangeWithDots
})

const setPage = (p: number | string) => {
  if (typeof p === 'number') {
    page.value = p
  }
}
</script>

<template>
  <div
    v-if="pagination?.count! > 0"
    class="mt-auto flex flex-col sm:flex-row items-center justify-between gap-4 py-6 border-t border-neutral-200 dark:border-neutral-800"
  >
    <div class="text-sm text-neutral-500 dark:text-neutral-400 italic">
      <span class="font-medium text-neutral-900 dark:text-neutral-100">{{ pagination?.size! * (pagination.page! - 1) + 1 }}</span>
      देखि
      <span class="font-medium text-neutral-900 dark:text-neutral-100">{{ Math.min(pagination.size! * pagination.page!, pagination.count!) }}</span>
      सम्म,
      जम्मा
      <span class="font-medium text-neutral-900 dark:text-neutral-100">{{ pagination.count }}</span>
      वस्तुहरू
    </div>

    <nav
      v-if="pagination.pages! > 1"
      class="inline-flex -space-x-px rounded-md shadow-sm"
      aria-label="पृष्ठांकन"
    >
      <!-- First Page -->
      <button
        :disabled="page === 1"
        class="relative inline-flex items-center rounded-l-md px-2 py-2 text-neutral-400 ring-1 ring-inset ring-neutral-300 dark:ring-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-800 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:z-20 hover:shadow-md active:scale-95"
        @click="page = 1"
      >
        <span class="sr-only">पहिलो</span>
        <svg
          class="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="11 17 6 12 11 7" />
          <polyline points="18 17 13 12 18 7" />
        </svg>
      </button>

      <!-- Previous -->
      <button
        :disabled="page === 1"
        class="relative inline-flex items-center px-2 py-2 text-neutral-400 ring-1 ring-inset ring-neutral-300 dark:ring-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-800 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:z-20 hover:shadow-md active:scale-95"
        @click="page > 1 && (page--)"
      >
        <span class="sr-only">अघिल्लो</span>
        <svg
          class="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>

      <!-- Pages -->
      <template
        v-for="(p, i) in displayedPages"
        :key="i"
      >
        <span
          v-if="p === '...'"
          class="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-neutral-700 dark:text-neutral-300 ring-1 ring-inset ring-neutral-300 dark:ring-neutral-700"
        >
          ...
        </span>
        <button
          v-else
          :aria-current="page === p ? 'page' : undefined"
          :class="[
            'relative inline-flex items-center px-4 py-2 text-sm font-semibold focus:z-20 focus:outline-offset-0 transition-all hover:z-20 hover:shadow-md active:scale-95',
            page === p
              ? 'z-10 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 ring-1 ring-inset ring-neutral-900 dark:ring-neutral-100 shadow-sm'
              : 'text-neutral-900 dark:text-neutral-100 ring-1 ring-inset ring-neutral-300 dark:ring-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-800 hover:text-accent',
          ]"
          @click="setPage(p)"
        >
          {{ p }}
        </button>
      </template>

      <!-- Next -->
      <button
        :disabled="page === pagination.pages"
        class="relative inline-flex items-center px-2 py-2 text-neutral-400 ring-1 ring-inset ring-neutral-300 dark:ring-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-800 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:z-20 hover:shadow-md active:scale-95"
        @click="page < pagination.pages && (page++)"
      >
        <span class="sr-only">अर्को</span>
        <svg
          class="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>

      <!-- Last Page -->
      <button
        :disabled="page === pagination.pages"
        class="relative inline-flex items-center rounded-r-md px-2 py-2 text-neutral-400 ring-1 ring-inset ring-neutral-300 dark:ring-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-800 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:z-20 hover:shadow-md active:scale-95"
        @click="page = pagination.pages"
      >
        <span class="sr-only">अन्तिम</span>
        <svg
          class="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="13 17 18 12 13 7" />
          <polyline points="6 17 11 12 6 7" />
        </svg>
      </button>
    </nav>
  </div>
</template>
