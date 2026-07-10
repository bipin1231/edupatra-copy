<template>
  <div class="min-h-screen flex flex-col bg-neutral-100 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200">
    <LayoutHeader />
    <main class="grow">
      <slot />
    </main>
    <LazyLayoutFooter hydrate-on-interaction />
  </div>
</template>

<script setup lang="ts">
const appConfig = useAppConfig()
const siteName = appConfig.siteName
useHead({
  titleTemplate: (titleChunk) => {
    return titleChunk ? `${titleChunk} - ${siteName}` : siteName
  },
})
</script>
