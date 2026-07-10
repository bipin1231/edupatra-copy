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
</script>
