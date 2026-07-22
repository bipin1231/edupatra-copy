import type { MaybeRefOrGetter } from 'vue'
import { toValue } from 'vue'

const FALLBACK_DESCRIPTION = 'Edupatra का ताजा शिक्षा समाचार, लेख र सूचना'
const FALLBACK_IMAGE = '/edupatra-logo.svg'

export type PageSeoInput = {
  title?: string | null
  description?: string | null
  image?: string | null
  ogType?: 'website' | 'article'
}

export function applyPageSeo(input: MaybeRefOrGetter<PageSeoInput>) {
  useSeoMeta({
    title: () => toValue(input).title?.trim() || undefined,
    description: () => toValue(input).description?.trim() || FALLBACK_DESCRIPTION,
    ogImage: () => toValue(input).image?.trim() || FALLBACK_IMAGE,
    ogType: () => toValue(input).ogType ?? 'website',
    twitterCard: () => toValue(input).image?.trim() ? 'summary_large_image' : 'summary',
  })
}
