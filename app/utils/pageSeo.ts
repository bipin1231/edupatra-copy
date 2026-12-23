import type { MaybeRefOrGetter } from 'vue'
import { toValue } from 'vue'

const FALLBACK_DESCRIPTION = 'Edupatra का ताजा शिक्षा समाचार, लेख र सूचना'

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
  /** Title drawn on the generated share card used when there is no image. Defaults to `title`. */
  imageTitle?: string | null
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
  // Cards come from the same host as the page's <NuxtImg> cards, so og:image is the exact
  // image (and cache entry) the page shows, not a second render on whatever host served the page.
  const cardOrigin = (useRuntimeConfig().public.imageResizeUrl || requestURL.origin).replace(/\/+$/, '')

  // Pages without an image share a generated title card (PNG, 1200x628) instead of the
  // SVG logo, which Facebook, WhatsApp, X and LinkedIn do not show as a preview.
  const uploadedImage = () => toValue(input).image?.trim() || undefined
  const shareImage = () => {
    const value = toValue(input)
    const cardTitle = value.imageTitle?.trim() || value.title?.trim() || appConfig.siteName
    return uploadedImage() || `${cardOrigin}${generatedOgImagePath(cardTitle, route.path)}`
  }

  useSeoMeta({
    title: () => toValue(input).title?.trim() || undefined,
    description: () => toValue(input).description?.trim() || FALLBACK_DESCRIPTION,
    ogTitle: () => toValue(input).title?.trim() || undefined,
    ogDescription: () => toValue(input).description?.trim() || FALLBACK_DESCRIPTION,
    ogImage: shareImage,
    ogImageType: () => uploadedImage() ? undefined : 'image/png',
    ogImageWidth: () => uploadedImage() ? undefined : 1200,
    ogImageHeight: () => uploadedImage() ? undefined : 628,
    ogType: () => toValue(input).ogType ?? 'website',
    twitterTitle: () => toValue(input).title?.trim() || undefined,
    twitterDescription: () => toValue(input).description?.trim() || FALLBACK_DESCRIPTION,
    twitterCard: 'summary_large_image',
  })

  useHead({
    script: computed(() => {
      const value = toValue(input)
      if (value.ogType === 'article')
        return []

      const title = value.title?.trim()
      const description = value.description?.trim() || FALLBACK_DESCRIPTION
      const image = shareImage()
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
