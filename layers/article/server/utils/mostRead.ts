import { and, eq, gte, isNotNull, sql } from 'drizzle-orm'
import { articles } from '~~/server/db/schema'
import { fetchPageViewsByPath, parseGoogleAnalyticsCredentials } from './googleAnalytics'

export type MostReadItem = {
  slug: string
  title: string
  publishedAt: string | Date | null
}

export const MOST_READ_KV_KEY = 'most-read:latest'
export const MOST_READ_LOOKBACK_DAYS = 15
export const MOST_READ_DEFAULT_LIMIT = 8

async function fetchEligibleArticles(): Promise<Map<string, MostReadItem>> {
  const rows = await useDb().select({
    slug: articles.slug,
    title: articles.title,
    publishedAt: articles.publishedAt,
  }).from(articles).where(and(
    eq(articles.published, true),
    isNotNull(articles.publishedAt),
    gte(articles.publishedAt, sql`NOW() - INTERVAL '15 days'`),
  ))

  return new Map(rows.map(row => [row.slug, {
    slug: row.slug,
    title: row.title,
    publishedAt: row.publishedAt,
  }]))
}

export async function fetchMostRead(limit = MOST_READ_DEFAULT_LIMIT): Promise<MostReadItem[]> {
  const size = Number.isFinite(limit) ? limit : MOST_READ_DEFAULT_LIMIT
  const storage = useKv()
  const cached = await storage.getItem<MostReadItem[]>(MOST_READ_KV_KEY)

  if (!cached) {
    console.warn('[most-read] No cached data yet')
    return []
  }

  return cached.slice(0, size)
}

export async function refreshMostReadKv(limit = MOST_READ_DEFAULT_LIMIT): Promise<MostReadItem[]> {
  const size = Number.isFinite(limit) ? limit : MOST_READ_DEFAULT_LIMIT
  const config = useRuntimeConfig()
  const propertyId = String(config.googleAnalyticsPropertyId ?? '').trim()
  const credentials = config.googleAnalyticsCredentialsJson

  const eligible = await fetchEligibleArticles()

  if (!propertyId || !parseGoogleAnalyticsCredentials(credentials)) {
    console.warn('[most-read] Google Analytics credentials not configured, skipping refresh')
    return []
  }

  if (eligible.size === 0) {
    const empty: MostReadItem[] = []
    await useKv().setItem(MOST_READ_KV_KEY, empty)
    return empty
  }

  const pageViews = await fetchPageViewsByPath({
    propertyId,
    credentials,
    startDate: `${MOST_READ_LOOKBACK_DAYS}daysAgo`,
    endDate: 'today',
  })

  const ranked: MostReadItem[] = []
  for (const { slug } of pageViews) {
    const article = eligible.get(slug)
    if (!article)
      continue
    ranked.push(article)
    if (ranked.length >= size)
      break
  }

  await useKv().setItem(MOST_READ_KV_KEY, ranked)
  return ranked
}
