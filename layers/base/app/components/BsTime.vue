<script setup lang="ts">
import { adToBsStr } from '../../utils/nepdate'

defineProps<{
  datetime: string | number | Date | null | undefined
}>()

function toIsoAttribute(value: string | number | Date): string {
  if (value instanceof Date)
    return value.toISOString()
  if (typeof value === 'number')
    return new Date(value).toISOString()
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString()
}

function bsLabel(value: string | number | Date | null | undefined): string {
  if (value == null || value === '')
    return ''
  return adToBsStr(value)
}
</script>

<template>
  <time
    v-if="datetime != null && datetime !== '' && bsLabel(datetime)"
    :datetime="toIsoAttribute(datetime)"
  >{{ bsLabel(datetime) }}</time>
</template>
