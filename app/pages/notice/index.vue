<template>
  <div class="main notice-board">
    <h1 class="notice-board__title">
      सूचना पाटी
    </h1>

    <div
      v-if="data?.results?.length"
      class="notice-board__grid"
    >
      <NuxtLink
        v-for="notice in data.results"
        :key="notice.slug"
        :to="`/notice/${notice.slug}`"
        class="notice-board__card"
      >
        <h2 class="notice-board__card-title">
          {{ notice.title }}
        </h2>

        <p
          v-if="notice.organization?.name"
          class="notice-board__card-org"
        >
          {{ notice.organization.name }}
        </p>

        <p
          v-if="notice.bsDate"
          class="notice-board__card-date"
        >
          {{ notice.bsDate }}
        </p>
      </NuxtLink>
    </div>

    <div
      v-else-if="!pending"
      class="notice-board__empty"
    >
      <p>कुनै सूचना फेला परेन।</p>
    </div>

    <div
      v-if="data?.pagination && data.pagination.pages > 1"
      class="notice-board__pagination"
    >
      <SitePagination :pagination="data.pagination" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouteQuery } from '@vueuse/router'

const page = useRouteQuery('page', 1, { transform: Number })

const { data, error, pending } = await useFetch('/api/notice', {
  query: computed(() => ({ page: page.value })),
})

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

useSeoMeta({
  title: 'सूचना पाटी',
})
</script>

<style scoped>
.notice-board__title {
  margin-bottom: 1.75rem;
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1.2;
  color: #3a3a3a;
}

.notice-board__grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.25rem;
}

.notice-board__card {
  display: flex;
  flex-direction: column;
  min-height: 11.5rem;
  padding: 1.75rem 1.5rem;
  background: #fff;
  border-radius: 2px;
  box-shadow: 0 1px 4px rgb(0 0 0 / 8%);
  transition: box-shadow 0.2s ease;
}

.notice-board__card:hover {
  box-shadow: 0 2px 10px rgb(0 0 0 / 12%);
}

.notice-board__card-title {
  margin-bottom: 0.75rem;
  font-size: 1.125rem;
  font-weight: 700;
  line-height: 1.55;
  color: #2e2e2e;
}

.notice-board__card-org {
  font-size: 0.9375rem;
  line-height: 1.5;
  color: #777;
}

.notice-board__card-date {
  margin-top: auto;
  padding-top: 2rem;
  font-size: 0.875rem;
  line-height: 1.4;
  color: #aaa;
}

.notice-board__empty {
  padding: 3rem 0;
  text-align: center;
  color: #888;
}

.notice-board__pagination {
  margin-top: 3rem;
}

@media (min-width: 768px) {
  .notice-board__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.25rem 1.5rem;
  }
}

:global(.dark) .notice-board__title {
  color: #f5f5f5;
}

:global(.dark) .notice-board__card {
  background: #262626;
  box-shadow: 0 1px 4px rgb(0 0 0 / 25%);
}

:global(.dark) .notice-board__card-title {
  color: #f5f5f5;
}

:global(.dark) .notice-board__card-org {
  color: #a3a3a3;
}

:global(.dark) .notice-board__card-date {
  color: #737373;
}

:global(.dark) .notice-board__empty {
  color: #a3a3a3;
}
</style>
