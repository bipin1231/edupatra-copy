<script setup lang="ts">
import { useJsonAdminApiPrefix } from '#layers/autoadmin/composables/jsonAdmin'
import { getAdminTitle } from '#layers/autoadmin/utils/autoadmin'
import { getErrorMessageFromError } from '#layers/autoadmin/utils/form'

const modelKey = (useRoute().params.modelKey as string).replace(/\/$/, '')
const jsonApi = useJsonAdminApiPrefix()
const toast = useToast()
const deploying = ref(false)

useHead({
  title: `${modelKey} | Configuration | ${getAdminTitle()}`,
})

async function deployAdsChanges() {
  deploying.value = true
  try {
    await $fetch('/api/ads/deploy', { method: 'POST' })
    toast.add({
      title: 'Deploy started',
      description: 'Saved ad changes will show on the site after the build finishes.',
      color: 'success',
    })
  }
  catch (error) {
    toast.add({
      title: 'Deploy failed',
      description: getErrorMessageFromError(error),
      color: 'error',
    })
  }
  finally {
    deploying.value = false
  }
}
</script>

<template>
  <AutoAdmin>
    <DataTable
      :list-api-base-override="jsonApi"
      :back-path="{ name: 'jsonadmin-index' }"
      back-text="Back to Configuration"
      list-route-name="jsonadmin-array-list"
    >
      <template v-if="modelKey === 'ads'" #actions-prepend>
        <UButton
          color="primary"
          icon="i-lucide-rocket"
          label="Deploy new changes"
          :loading="deploying"
          @click="deployAdsChanges"
        />
      </template>
    </DataTable>
  </AutoAdmin>
</template>
