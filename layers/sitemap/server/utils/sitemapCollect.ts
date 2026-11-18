import { articles, authors, categories, notices, tags } from '~~/server/db/schema'
import { useDb } from '#layers/base/server/utils/db'
import { listCartoons } from '~/data/cartoons'
import { and, asc, desc, eq, gte, isNotNull } from 'drizzle-orm'
import {
  SITEMAP_NEWS_MAX_AGE_MS,
  toNewsSitemapEntry,
  toSitemapEntry,
  type NewsSitemapEntry,
  type SitemapEntry,
} from './sitemapUrls'

const STATIC_SITEMAP_PATHS = [
  '/',
  '/news',
  '/notice',
  '/category',
  '/category/archived',
  '/author',
  '/tag',
  '/archive',
  '/search',
  '/cartoon',
  '/advertise-with-us',
  '/privacy',
]

export async function collectArticleSitemapEntries(): Promise<SitemapEntry[]> {
  const db = useDb()
  const rows = await db
    .select({
      slug: articles.slug,
      publishedAt: articles.publishedAt,
      updatedAt: articles.updatedAt,
    })
    .from(articles)
    .where(eq(articles.published, true))
    .orderBy(desc(articles.publishedAt))

  return rows.map(article =>
    toSitemapEntry(`/news/${article.slug}`, article.updatedAt ?? article.publishedAt),
  )
}

/** Published articles from the last 2 days for the Google News sitemap. */
export async function collectNewsSitemapEntries(): Promise<NewsSitemapEntry[]> {
  const db = useDb()
  const since = new Date(Date.now() - SITEMAP_NEWS_MAX_AGE_MS)
  const rows = await db
    .select({
      slug: articles.slug,
      title: articles.title,
      publishedAt: articles.publishedAt,
    })
    .from(articles)
    .where(and(
      eq(articles.published, true),
      isNotNull(articles.publishedAt),
      gte(articles.publishedAt, since),
    ))
    .orderBy(desc(articles.publishedAt))

  const entries: NewsSitemapEntry[] = []
  for (const article of rows) {
    if (!article.publishedAt)
      continue
    const entry = toNewsSitemapEntry(`/news/${article.slug}`, article.title, article.publishedAt)
    if (entry)
      entries.push(entry)
  }
  return entries
}

export async function collectTagSitemapEntries(): Promise<SitemapEntry[]> {
  const db = useDb()
  const rows = await db
    .select({
      slug: tags.slug,
      updatedAt: tags.updatedAt,
    })
    .from(tags)
    .orderBy(asc(tags.slug))

  return rows.map(tag => toSitemapEntry(`/tag/${tag.slug}`, tag.updatedAt))
}

export async function collectPageSitemapEntries(): Promise<SitemapEntry[]> {
  const db = useDb()

  const [categoryRows, authorRows, noticeRows] = await Promise.all([
    db.select({
      slug: categories.slug,
      updatedAt: categories.updatedAt,
    })
      .from(categories)
      .where(eq(categories.isArchived, false))
      .orderBy(asc(categories.slug)),
    db.select({
      slug: authors.slug,
      updatedAt: authors.updatedAt,
    })
      .from(authors)
      .orderBy(asc(authors.slug)),
    db.select({
      slug: notices.slug,
      updatedAt: notices.updatedAt,
      createdAt: notices.createdAt,
    })
      .from(notices)
      .where(eq(notices.published, true))
      .orderBy(desc(notices.createdAt)),
  ])

  return [
    ...STATIC_SITEMAP_PATHS.map(path => toSitemapEntry(path)),
    ...categoryRows.map(row => toSitemapEntry(`/category/${row.slug}`, row.updatedAt)),
    ...authorRows.map(row => toSitemapEntry(`/author/${row.slug}`, row.updatedAt)),
    ...noticeRows.map(row => toSitemapEntry(`/notice/${row.slug}`, row.updatedAt ?? row.createdAt)),
    ...listCartoons().map(cartoon => toSitemapEntry(`/cartoon/${cartoon.slug}`)),
  ]
}
