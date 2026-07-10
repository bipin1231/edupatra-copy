<template>
  <div class="min-h-screen flex flex-col bg-neutral-100 text-neutral-800 dark:bg-neutral-950 dark:text-neutral-200">
    <header class="px-4 py-6">
      <div class="mx-auto flex w-full max-w-md items-center justify-center gap-3">
        <NuxtLink
          to="/"
          class="flex items-center gap-3 transition opacity-90 hover:opacity-100"
        >
          <img
            v-if="logoPath"
            :src="logoPath"
            :alt="siteName"
            class="h-10 w-auto"
          >
          <span class="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            {{ siteName }}
          </span>
        </NuxtLink>
      </div>
    </header>

    <main class="flex flex-1 items-center justify-center px-4 pb-12">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
const appConfig = useAppConfig()
const siteName = appConfig.siteName
const logoPath = appConfig.logoPath

useHead({
  title: 'Log in',
  titleTemplate: (titleChunk) => {
    return titleChunk ? `${titleChunk} - ${siteName}` : siteName
  },
})
</script>
