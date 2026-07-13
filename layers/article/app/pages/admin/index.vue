<script setup lang="ts">
import { getAdminTitle } from '#layers/autoadmin/utils/autoadmin'

const auth = useAuth()

useHead({
  title: `Dashboard | ${getAdminTitle()}`,
})
</script>

<template>
  <AutoAdmin>
    <EntityGrid />
    <RecentArticlesAdmin v-if="auth.user?.value?.role === 'admin'" />
  </AutoAdmin>
</template>
