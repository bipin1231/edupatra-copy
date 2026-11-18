<template>
  <component
    :is="rootTag"
    v-if="ad"
    v-bind="rootBind"
    :class="wrapperClass"
    aria-label="Advertisement"
  >
    <img
      v-if="ad.desktopImage"
      :src="ad.desktopImage"
      :alt="ad.description"
      :class="['hidden md:block', desktopClass]"
      loading="lazy"
    >

    <img
      v-if="ad.mobileImage"
      :src="ad.mobileImage"
      :alt="ad.description"
      :class="['md:hidden', mobileClass]"
      loading="lazy"
    >
  </component>
</template>

<script setup lang="ts">
import { NuxtLink } from '#components'
import { computed } from 'vue'

function isInternalAdHref(href: string) {
  return href.startsWith('/') && !href.startsWith('//')
}

function adHrefOpensInNewTab(href: string) {
  return (
    href.startsWith('http://')
    || href.startsWith('https://')
    || href.startsWith('//')
  )
}

type AdSlotConfig = {
  _id?: string
  slot: string
  published?: boolean
  desktopImage?: string
  mobileImage?: string
  description?: string
  href?: string
}

const props = withDefaults(
  defineProps<{
    slot: string
    wrapperClass?: string
    desktopClass?: string
    mobileClass?: string
  }>(),
  {
    wrapperClass: 'flex w-full justify-center',
    desktopClass: 'mb-2 h-auto w-auto max-w-none shrink-0',
    mobileClass: 'mb-2 h-auto w-auto max-w-none shrink-0',
  },
)

const appConfig = useAppConfig()

const ad = computed<AdSlotConfig | null>(() => {
  const cfg = appConfig as { adSlots?: AdSlotConfig[] }
  const adSlots = cfg.adSlots
  if (!Array.isArray(adSlots))
    return null
  return adSlots.find(adSlot => adSlot.slot === props.slot && adSlot.published !== false) ?? null
})

const rootTag = computed(() => {
  const href = ad.value?.href?.trim()
  if (!href)
    return 'div'
  return isInternalAdHref(href) ? NuxtLink : 'a'
})

const rootBind = computed(() => {
  const href = ad.value?.href?.trim()
  if (!href)
    return {}
  if (isInternalAdHref(href))
    return { to: href, rel: 'sponsored' }
  if (adHrefOpensInNewTab(href)) {
    return {
      href,
      target: '_blank',
      rel: 'sponsored noopener noreferrer',
    }
  }
  return { href, rel: 'sponsored' }
})
</script>
