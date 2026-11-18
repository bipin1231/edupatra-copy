import type { MaybeRefOrGetter } from 'vue'
import { toValue } from 'vue'

const FALLBACK_DESCRIPTION = 'Edupatra का ताजा शिक्षा समाचार, लेख र सूचना'
const FALLBACK_IMAGE = '/edupatra-logo.svg'

export type PageJsonLdType =
  | 'WebPage'
  | 'WebSite'
  | 'CollectionPage'
  | 'ProfilePage'
  | 'SearchResultsPage'

export type PageSeoInput = {
  title?: string | null
  description?: string | null
  image?: string | null
  ogType?: 'website' | 'article'
  /** Defaults to WebPage. Skipped when ogType is article (NewsArticle JSON-LD is used instead). */
  jsonLdType?: PageJsonLdType
}

function toAbsoluteUrl(url: string, origin: string) {
  try {
    return new URL(url, origin).href
  }
  catch {
    return url
  }
}

export function applyPageSeo(input: MaybeRefOrGetter<PageSeoInput>) {
  const requestURL = useRequestURL()
  const route = useRoute()
  const appConfig = useAppConfig()

  useSeoMeta({
    title: () => toValue(input).title?.trim() || undefined,
    description: () => toValue(input).description?.trim() || FALLBACK_DESCRIPTION,
    ogTitle: () => toValue(input).title?.trim() || undefined,
    ogDescription: () => toValue(input).description?.trim() || FALLBACK_DESCRIPTION,
    ogImage: () => toValue(input).image?.trim() || FALLBACK_IMAGE,
    ogType: () => toValue(input).ogType ?? 'website',
    twitterTitle: () => toValue(input).title?.trim() || undefined,
    twitterDescription: () => toValue(input).description?.trim() || FALLBACK_DESCRIPTION,
    twitterCard: () => toValue(input).image?.trim() ? 'summary_large_image' : 'summary',
  })

  useHead({
    script: computed(() => {
      const value = toValue(input)
      if (value.ogType === 'article')
        return []

      const title = value.title?.trim()
      const description = value.description?.trim() || FALLBACK_DESCRIPTION
      const image = value.image?.trim() || FALLBACK_IMAGE
      const type = value.jsonLdType ?? 'WebPage'
      const pageUrl = new URL(route.path, requestURL.origin).href

      const jsonLd: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': type,
        name: title || appConfig.siteName,
        description,
        url: pageUrl,
        image: toAbsoluteUrl(image, requestURL.origin),
        isPartOf: {
          '@type': 'WebSite',
          name: appConfig.siteName,
          url: requestURL.origin,
        },
      }

      if (type === 'WebSite') {
        jsonLd.url = requestURL.origin
        jsonLd.potentialAction = {
          '@type': 'SearchAction',
          target: `${requestURL.origin}/search?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        }
      }

      return [{
        type: 'application/ld+json',
        key: 'page-jsonld',
        innerHTML: JSON.stringify(jsonLd),
      }]
    }),
  })
}
