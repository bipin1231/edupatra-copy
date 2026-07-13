<template>
  <div class="main">
    <header>
      <h1 class="heading">
        कार्टून
      </h1>
    </header>

    <div
      v-if="cartoons?.length"
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
    >
      <NuxtLink
        v-for="cartoon in cartoons"
        :key="cartoon.slug"
        :to="`/cartoon/${cartoon.slug}`"
        class="block"
      >
        <!-- provider="cloudflare" -->
        <NuxtImg
          v-if="cartoon.thumb"
          :src="cartoon.thumb"
          :alt="cartoon.title"
          class="w-full h-auto rounded-lg"
          width="600"
          height="441"
          loading="lazy"
        />
        <p class="mt-2 text-sm text-neutral-600">
          {{ cartoon.title }}
        </p>
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
const { data: cartoons, error } = await useFetch('/api/cartoon')

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

useSeoMeta({
  title: 'कार्टून',
})
</script>
