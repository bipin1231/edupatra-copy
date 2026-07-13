<template>
  <section
    class="border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900"
    aria-label="Most read articles"
  >
    <header class="px-3 py-2">
      <h2 class="font-sans! text-xl! font-bold uppercase tracking-tight text-neutral-800 dark:text-neutral-100 md:text-lg">
        Most Read
      </h2>
    </header>

    <div class="px-3 pb-3">
      <p
        v-if="isLoading"
        class="text-xs text-neutral-500 dark:text-neutral-400"
      >
        Loading…
      </p>

      <p
        v-else-if="hasError"
        class="text-xs text-neutral-600 dark:text-neutral-400"
      >
        Most Read is unavailable.
      </p>

      <p
        v-else-if="!items.length"
        class="text-xs text-neutral-600 dark:text-neutral-400"
      >
        No articles yet.
      </p>

      <ul
        v-else
        class="space-y-2"
      >
        <li
          v-for="item in items"
          :key="item.slug"
          class="py-1"
        >
          <NuxtLink
            :to="`/news/${item.slug}`"
            class="group block"
          >
            <p class="text-lg font-semibold leading-snug text-neutral-900 transition-opacity group-hover:opacity-70 dark:text-neutral-100">
              {{ item.title }}
            </p>
            <NuxtTime
              v-if="item.publishedAt"
              :datetime="item.publishedAt"
              date-style="medium"
              class="mt-1 block font-sans text-xs text-neutral-600 dark:text-neutral-400"
            />
          </NuxtLink>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
const { items, status, ensureLoaded } = useMostRead()

const isLoading = computed(() => status.value === 'idle' || status.value === 'pending')
const hasError = computed(() => status.value === 'error')

onMounted(() => {
  ensureLoaded()
})
</script>
