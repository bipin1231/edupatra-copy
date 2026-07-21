<script setup lang="ts">
import type { CalendarDate } from '@internationalized/date'
import { getLocalTimeZone } from '@internationalized/date'
import {
  adCalendarDateToBsString,
  calendarDateToAdString,
  formatBsHeading,
  getBsMaxValue,
  getBsMinValue,
  getBsMonthName,
  parseAdModelValue,
  toAdCalendarDate,
  toBsCalendarValue,
} from '../../utils/calendarDate'

type DateRange = {
  start: Date | undefined
  end: Date | undefined
} | `${string},${string}` | undefined

type DateRangeValue = {
  start: CalendarDate | undefined
  end: CalendarDate | undefined
}

const props = defineProps<{
  modelValue?: DateRange | string
  mode?: 'date' | 'string'
  placeholder?: string
  buttonVariant?: 'soft' | 'solid' | 'outline' | 'ghost' | 'link' | 'subtle'
  block?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [DateRange]
}>()

const defaultMode = 'string' as const
let dateMode: 'date' | 'string'

if (props.mode) {
  dateMode = props.mode
}
else if (typeof props.modelValue === 'string') {
  dateMode = 'string'
}
else if (typeof props.modelValue === 'object') {
  dateMode = 'date'
}
else {
  dateMode = defaultMode
}

const open = ref(false)
const adStart = ref<CalendarDate | null>(null)
const adEnd = ref<CalendarDate | null>(null)
const rangeSelection = ref<DateRangeValue>({ start: undefined, end: undefined })
const calendarPlaceholder = ref(toBsCalendarValue(null))
const calendarMinValue = getBsMinValue()
const calendarMaxValue = getBsMaxValue()

function emptyRange(): DateRangeValue {
  return { start: undefined, end: undefined }
}

function formatDateOutput(date: CalendarDate) {
  if (dateMode === 'string')
    return calendarDateToAdString(date) ?? ''
  return toAdCalendarDate(date).toDate(getLocalTimeZone())
}

function formatRangeOutput(): DateRange {
  if (!adStart.value || !adEnd.value) {
    return dateMode === 'string' ? undefined : { start: undefined, end: undefined }
  }
  if (dateMode === 'string') {
    return `${formatDateOutput(adStart.value)},${formatDateOutput(adEnd.value)}` as `${string},${string}`
  }
  return {
    start: formatDateOutput(adStart.value) as Date,
    end: formatDateOutput(adEnd.value) as Date,
  }
}

function syncRangeFromAdDates() {
  if (adStart.value && adEnd.value) {
    rangeSelection.value = {
      start: toBsCalendarValue(adStart.value),
      end: toBsCalendarValue(adEnd.value),
    }
    return
  }
  rangeSelection.value = emptyRange()
}

function syncFromModelValue(modelValue: typeof props.modelValue) {
  if (typeof modelValue === 'string') {
    const [start, end] = modelValue.split(',')
    adStart.value = parseAdModelValue(start)
    adEnd.value = parseAdModelValue(end)
  }
  else if (modelValue && typeof modelValue === 'object') {
    adStart.value = parseAdModelValue(modelValue.start)
    adEnd.value = parseAdModelValue(modelValue.end)
  }
  else {
    adStart.value = null
    adEnd.value = null
  }
  syncRangeFromAdDates()
}

syncFromModelValue(props.modelValue)

watch(() => props.modelValue, (newValue) => {
  if (!open.value)
    syncFromModelValue(newValue)
})

watch(open, (isOpen) => {
  if (isOpen) {
    syncFromModelValue(props.modelValue)
    calendarPlaceholder.value = toBsCalendarValue(adStart.value)
  }
})

function onValidRange(value: { start: CalendarDate, end: CalendarDate }) {
  adStart.value = toAdCalendarDate(value.start)
  adEnd.value = toAdCalendarDate(value.end)
  syncRangeFromAdDates()
  emit('update:modelValue', formatRangeOutput())
  open.value = false
}

function formatLabelDate(value: CalendarDate) {
  const bsStr = adCalendarDateToBsString(value)
  const [y, m, d] = bsStr.split('-').map(Number)
  return `${getBsMonthName(m)} ${d}, ${y}`
}

function getDateLabel() {
  if (!adStart.value || !adEnd.value)
    return props.placeholder || 'Pick a date range'
  return `${formatLabelDate(adStart.value)} - ${formatLabelDate(adEnd.value)}`
}

function clearDate() {
  adStart.value = null
  adEnd.value = null
  rangeSelection.value = emptyRange()
  emit('update:modelValue', dateMode === 'string' ? undefined : { start: undefined, end: undefined })
}
</script>

<template>
  <UPopover
    v-model:open="open"
    :class="block ? 'w-full' : undefined"
  >
    <UButton
      color="neutral"
      trailing-icon="i-lucide-calendar-days"
      :class="block ? 'w-full justify-between' : undefined"
      :ui="{
        trailingIcon: 'text-dimmed ml-1',
      }"
      :variant="buttonVariant || 'outline'"
    >
      <template v-if="adStart && adEnd">
        {{ getDateLabel() }}
      </template>
      <template v-else>
        <span class="text-sm text-dimmed">{{ placeholder || 'Pick a date range' }}</span>
      </template>
    </UButton>

    <template #content>
      <div class="flex flex-col gap-2 p-2">
        <UCalendar
          v-model="rangeSelection"
          :placeholder="calendarPlaceholder"
          range
          color="neutral"
          :min-value="calendarMinValue"
          :max-value="calendarMaxValue"
          class="p-1"
          :initial-focus="false"
          view-control
          year-controls
          month-controls
          @update:valid-model-value="onValidRange"
        >
          <template #heading="{ date, view, setView }">
            <UButton
              :label="formatBsHeading(date, view)"
              size="sm"
              color="neutral"
              variant="ghost"
              block
              @click="setView(view === 'day' ? 'month' : view === 'month' ? 'year' : 'day')"
            />
          </template>
          <template #month-cell="{ month }">
            {{ getBsMonthName(month.month) }}
          </template>
          <template #year-cell="{ year }">
            {{ year.year }}
          </template>
        </UCalendar>
        <UButton
          color="neutral"
          variant="soft"
          block
          size="sm"
          @click="clearDate()"
        >
          Clear Date
        </UButton>
      </div>
    </template>
  </UPopover>
</template>
