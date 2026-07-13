<template>
  <article
    v-if="obj"
    class="main"
  >
    <header class="mb-8">
      <h1 class="heading">
        {{ obj.title }}
      </h1>
    </header>

    <!-- provider="cloudflare" -->
    <NuxtImg
      v-if="obj.full"
      :src="obj.full"
      :alt="obj.title"
      class="w-full h-auto"
      width="1200"
      height="882"
      loading="lazy"
    />
  </article>
</template>

<script setup lang="ts">
const route = useRoute()
const slug = route.params.slug as string

const { data: obj, error } = await useFetch(`/api/cartoon/${slug}`)

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

useSeoMeta({
  title: () => obj.value?.title || 'Cartoon',
})
</script>
