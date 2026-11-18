<script setup lang="ts">
import { adToBsStr, adToBsWeekday, adToEnStr, adToEnWeekday } from '../../utils/nepdate'

defineProps<{
  datetime: string | number | Date | null | undefined
}>()

function toIsoAttribute(value: string | number | Date): string {
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'number') return new Date(value).toISOString()
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString()
}

function withWeekday(label: string, day: string): string {
  if (!label) return ''
  return day ? `${day}, ${label}` : label
}

function bsLabel(value: string | number | Date | null | undefined): string {
  if (value == null || value === '') return ''
  return withWeekday(adToBsStr(value), adToBsWeekday(value))
}

function adLabel(value: string | number | Date | null | undefined): string {
  if (value == null || value === '') return ''
  return withWeekday(adToEnStr(value), adToEnWeekday(value))
}
</script>

<template>
  <time
    v-if="datetime != null && datetime !== '' && bsLabel(datetime)"
    :datetime="toIsoAttribute(datetime)"
    :title="adLabel(datetime) || undefined"
  >
    {{ bsLabel(datetime) }}
  </time>
</template>
