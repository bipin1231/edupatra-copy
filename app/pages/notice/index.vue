<template>
    <div class="main">
      <header>
        <h1 class="heading">
          सूचना
        </h1>
      </header>
  
      <div
        v-if="data?.results?.length"
        class="grid grid-cols-1 md:grid-cols-2 gap-8"
      >
        <NuxtLink
          v-for="notice in data.results"
          :key="notice.slug"
          :to="`/notice/${notice.slug}`"
          class="block border border-neutral-200 dark:border-neutral-800 rounded-lg p-4 hover:bg-neutral-50 dark:hover:bg-neutral-900"
        >
          <h2 class="font-semibold text-lg mb-2">
            {{ notice.title }}
          </h2>
          <p
            v-if="notice.organization?.name"
            class="text-sm text-neutral-500"
          >
            {{ notice.organization.name }}
          </p>
        </NuxtLink>
      </div>
  
      <div
        v-if="data?.pagination && data.pagination.pages > 1"
        class="mt-12"
      >
        <SitePagination :pagination="data.pagination" />
      </div>
    </div>
  </template>
  
  <script setup lang="ts">
  import { useRouteQuery } from '@vueuse/router'
  
  const page = useRouteQuery('page', 1, { transform: Number })
  
  const { data, error } = await useFetch('/api/notice', {
    query: computed(() => ({ page: page.value })),
  })
  
  if (error.value) {
    showError({
      statusCode: error.value.statusCode,
      statusMessage: error.value.statusMessage,
    })
  }
  
  useSeoMeta({
    title: 'सूचना',
  })
  </script>
  