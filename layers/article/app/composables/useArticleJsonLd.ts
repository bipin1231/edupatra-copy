import type { MaybeRefOrGetter } from 'vue'
import { toValue } from 'vue'

export type ArticleJsonLdInput = {
  title: string
  subtitle?: string | null
  byline?: string | null
  excerpt?: string | null
  featureImage?: string | null
  headerImage?: string | null
  publishedAt?: string | Date | null
  updatedAt?: string | Date | null
  authors?: { slug: string, name: string }[]
  tags?: { slug: string, name: string }[]
  categories?: { slug: string, name: string }[]
}

function toAbsoluteUrl(url: string, origin: string): string {
  try {
    return new URL(url, origin).href
  }
  catch {
    return url
  }
}

const MAY_2026_START_MS = Date.UTC(2026, 4, 1)

function resolveDateModified(
  publishedAt: string | Date | null | undefined,
  updatedAt: string | Date | null | undefined,
): string | undefined {
  const datePublished = toIsoDate(publishedAt)
  if (!datePublished)
    return toIsoDate(updatedAt)

  const publishedMs = new Date(datePublished).getTime()
  if (Number.isFinite(publishedMs) && publishedMs < MAY_2026_START_MS)
    return datePublished

  return toIsoDate(updatedAt) ?? datePublished
}

function toIsoDate(value: string | Date | null | undefined): string | undefined {
  if (value == null || value === '')
    return undefined
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime()))
    return undefined
  return date.toISOString()
}

type JsonLdAuthor = { '@type': 'Person', 'name': string, 'url'?: string } | { '@type': 'Organization', 'name': string }

function isEditorialOrganizationByline(byline: string): boolean {
  const lower = byline.trim().toLowerCase()
  return lower === 'editorial' || lower === 'nepali times'
}

function shouldUseBylineAsJsonLdAuthor(byline: string): boolean {
  const normalized = byline.trim()
  if (!normalized)
    return false

  if (/\bby\b/i.test(normalized) || /\bin\b/i.test(normalized))
    return false

  return true
}

function buildAuthors(
  article: ArticleJsonLdInput,
  origin: string,
  siteName: string,
): JsonLdAuthor[] {
  if (article.authors?.length) {
    return article.authors.map(author => ({
      '@type': 'Person' as const,
      'name': author.name,
      'url': new URL(`/author/${author.slug}`, origin).href,
    }))
  }

  const byline = article.byline?.trim()
  if (!byline)
    return []

  if (isEditorialOrganizationByline(byline))
    return [{ '@type': 'Organization', 'name': siteName }]

  if (shouldUseBylineAsJsonLdAuthor(byline))
    return [{ '@type': 'Person', 'name': byline }]

  return []
}

function buildArticleJsonLd(
  article: ArticleJsonLdInput,
  slug: string,
  origin: string,
  siteName: string,
) {
  const pageUrl = new URL(`/news/${slug}`, origin).href
  const images = [article.featureImage, article.headerImage]
    .filter((url): url is string => !!url?.trim())
    .map(url => toAbsoluteUrl(url, origin))

  const datePublished = toIsoDate(article.publishedAt)
  const dateModified = resolveDateModified(article.publishedAt, article.updatedAt)
  const articleSection = article.categories?.[0]?.name
  const authors = buildAuthors(article, origin, siteName)

  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    'headline': article.title,
    ...(article.subtitle?.trim() ? { alternativeHeadline: article.subtitle.trim() } : {}),
    ...(article.excerpt?.trim() ? { description: article.excerpt.trim() } : {}),
    ...(images.length ? { image: images } : {}),
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ? { dateModified } : {}),
    ...(authors.length ? { author: authors } : {}),
    'publisher': {
      '@type': 'Organization',
      'name': siteName,
      'logo': {
        '@type': 'ImageObject',
        'url': new URL('/brand/nepali-times.png', origin).href,
      },
    },
    'mainEntityOfPage': {
      '@type': 'WebPage',
      '@id': pageUrl,
    },
    ...(articleSection ? { articleSection } : {}),
    ...(article.tags?.length
      ? { keywords: article.tags.map(tag => tag.name).join(', ') }
      : {}),
  }
}

export function useArticleJsonLd(
  article: MaybeRefOrGetter<ArticleJsonLdInput | null | undefined>,
  slug: MaybeRefOrGetter<string>,
) {
  const requestURL = useRequestURL()
  const appConfig = useAppConfig()

  useHead({
    script: computed(() => {
      const value = toValue(article)
      const articleSlug = toValue(slug)
      if (!value)
        return []

      const jsonLd = buildArticleJsonLd(
        value,
        articleSlug,
        requestURL.origin,
        appConfig.siteName,
      )

      return [{
        type: 'application/ld+json',
        key: 'article-jsonld',
        innerHTML: JSON.stringify(jsonLd),
      }]
    }),
  })
}
