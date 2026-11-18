import { useR2 } from './r2'
import {
  collectArticleSitemapEntries,
  collectNewsSitemapEntries,
  collectPageSitemapEntries,
  collectTagSitemapEntries,
} from './sitemapCollect'
import {
  SITEMAP_ARTICLE_CHUNK_SIZE,
  SITEMAP_INDEX_KEY,
  SITEMAP_NEWS_CHUNK_SIZE,
  SITEMAP_R2_PREFIX,
  buildNewsUrlsetXml,
  buildSitemapIndexXml,
  buildUrlsetXml,
  chunkEntries,
  r2PublicOrigin,
  type NewsSitemapEntry,
  type SitemapEntry,
} from './sitemapUrls'

const XML_CACHE_CONTROL = 'public, max-age=3600'

export type SitemapFile = {
  key: string
  xml: string
}

export type SitemapBuildResult = {
  files: SitemapFile[]
  index: string
  articles: number
  news: number
  tags: number
  pages: number
}

async function putXml(key: string, xml: string) {
  const r2 = useR2()
  await r2.put(key, xml, {
    httpMetadata: {
      contentType: 'application/xml; charset=utf-8',
      cacheControl: XML_CACHE_CONTROL,
    },
  })
}

function publicUrl(key: string): string {
  return `${r2PublicOrigin()}/${key}`
}

function latestLastmod(entries: SitemapEntry[]): string | undefined {
  let latest: string | undefined
  for (const entry of entries) {
    if (!entry.lastmod)
      continue
    if (!latest || entry.lastmod > latest)
      latest = entry.lastmod
  }
  return latest
}

function latestNewsPublicationDate(entries: NewsSitemapEntry[]): string | undefined {
  let latest: string | undefined
  for (const entry of entries) {
    if (!latest || entry.publicationDate > latest)
      latest = entry.publicationDate
  }
  return latest
}

/** Build all sitemap XML files (no upload). */
export async function buildSitemapFiles(): Promise<SitemapBuildResult> {
  const [articles, news, tags, pages] = await Promise.all([
    collectArticleSitemapEntries(),
    collectNewsSitemapEntries(),
    collectTagSitemapEntries(),
    collectPageSitemapEntries(),
  ])

  const now = new Date().toISOString()
  const indexEntries: SitemapEntry[] = []
  const files: SitemapFile[] = []

  const articleChunks = chunkEntries(articles, SITEMAP_ARTICLE_CHUNK_SIZE)
  for (const [i, chunk] of articleChunks.entries()) {
    const key = articleChunks.length === 1
      ? `${SITEMAP_R2_PREFIX}/articles.xml`
      : `${SITEMAP_R2_PREFIX}/articles-${i + 1}.xml`
    files.push({ key, xml: buildUrlsetXml(chunk) })
    indexEntries.push({
      loc: publicUrl(key),
      lastmod: latestLastmod(chunk) ?? now,
    })
  }

  // Always publish news.xml (may be empty when nothing published in the last 2 days).
  const newsChunks = chunkEntries(news, SITEMAP_NEWS_CHUNK_SIZE)
  for (const [i, chunk] of newsChunks.entries()) {
    const key = newsChunks.length === 1
      ? `${SITEMAP_R2_PREFIX}/news.xml`
      : `${SITEMAP_R2_PREFIX}/news-${i + 1}.xml`
    files.push({ key, xml: buildNewsUrlsetXml(chunk) })
    indexEntries.push({
      loc: publicUrl(key),
      lastmod: latestNewsPublicationDate(chunk) ?? now,
    })
  }

  const tagsKey = `${SITEMAP_R2_PREFIX}/tags.xml`
  files.push({ key: tagsKey, xml: buildUrlsetXml(tags) })
  indexEntries.push({
    loc: publicUrl(tagsKey),
    lastmod: latestLastmod(tags) ?? now,
  })

  const pagesKey = `${SITEMAP_R2_PREFIX}/pages.xml`
  files.push({ key: pagesKey, xml: buildUrlsetXml(pages) })
  indexEntries.push({
    loc: publicUrl(pagesKey),
    lastmod: latestLastmod(pages) ?? now,
  })

  files.push({
    key: SITEMAP_INDEX_KEY,
    xml: buildSitemapIndexXml(indexEntries),
  })

  return {
    files,
    index: publicUrl(SITEMAP_INDEX_KEY),
    articles: articles.length,
    news: news.length,
    tags: tags.length,
    pages: pages.length,
  }
}

export type SitemapPublishResult = SitemapBuildResult & { fileCount: number }

export async function publishSitemapsToR2(): Promise<SitemapPublishResult> {
  const result = await buildSitemapFiles()
  for (const file of result.files)
    await putXml(file.key, file.xml)

  return {
    ...result,
    fileCount: result.files.length,
  }
}
