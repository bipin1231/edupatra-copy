<template>
  <AuthLogin />
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'login',
  auth: {
    only: 'guest',
  },
})

useSeoMeta({
  robots: 'noindex, nofollow',
})
</script>
