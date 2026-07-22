<template>
  <div class="main">
    <header class="mb-8 border-b border-neutral-200 dark:border-neutral-700 pb-4">
      <h1 class="heading mb-0">
        कार्टून
      </h1>
    </header>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <NuxtLink
        v-for="cartoon in cartoons"
        :key="cartoon.slug"
        :to="`/cartoon/${cartoon.slug}`"
        class="block"
      >
        <!-- provider="cloudflare" disabled: absolute media URLs -->
        <NuxtImg
          :src="cartoon.thumb"
          :alt="cartoon.title"
          class="w-full h-auto"
          width="600"
          height="441"
          loading="lazy"
        />
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { listCartoons } from '~/data/cartoons'

const cartoons = listCartoons()

applyPageSeo({
  title: 'कार्टून',
  description: 'Edupatra का कार्टूनहरू',
  jsonLdType: 'CollectionPage',
})
</script>
