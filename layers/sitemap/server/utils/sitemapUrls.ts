export type SitemapEntry = {
  loc: string
  lastmod?: string
}

/** Google News sitemap entry (articles published in the last 2 days). */
export type NewsSitemapEntry = {
  loc: string
  title: string
  /** Original publication datetime (W3C / ISO 8601). */
  publicationDate: string
}

export const SITEMAP_R2_PREFIX = 'sitemap'
export const SITEMAP_INDEX_KEY = `${SITEMAP_R2_PREFIX}/sitemap_index.xml`
export const SITEMAP_ARTICLE_CHUNK_SIZE = 20000
/** Google News allows at most 1,000 `<news:news>` entries per sitemap file. */
export const SITEMAP_NEWS_CHUNK_SIZE = 1000
/** Only articles published within this window belong in the news sitemap. */
export const SITEMAP_NEWS_MAX_AGE_MS = 2 * 24 * 60 * 60 * 1000

export const NEWS_PUBLICATION_NAME = 'Edupatra'
export const NEWS_PUBLICATION_LANGUAGE = 'ne'

export function siteOrigin(): string {
  const raw = process.env.NUXT_PUBLIC_BASE_URL || ''
  if (!raw.trim())
    throw new Error('NUXT_PUBLIC_BASE_URL is not set')
  return raw.trim().replace(/\/$/, '')
}

export function r2PublicOrigin(): string {
  let raw = process.env.NUXT_R2_PUBLIC_URL
    || process.env.NUXT_PUBLIC_R2_PUBLIC_URL
    || process.env.NUXT_S3_PUBLIC_URL
    || ''
  if (!raw.trim()) {
    try {
      raw = String(useRuntimeConfig().public.r2PublicUrl || '')
    }
    catch {
      // Outside Nuxt (e.g. local sitemap script)
    }
  }
  if (!raw.trim())
    throw new Error('NUXT_R2_PUBLIC_URL (or NUXT_S3_PUBLIC_URL) is not set')
  return raw.trim().replace(/\/$/, '')
}

export function toSitemapEntry(path: string, lastmod?: Date | string | null): SitemapEntry {
  const loc = path.startsWith('http') ? path : `${siteOrigin()}${path.startsWith('/') ? path : `/${path}`}`
  if (!lastmod)
    return { loc }

  const date = lastmod instanceof Date ? lastmod : new Date(lastmod)
  if (Number.isNaN(date.getTime()))
    return { loc }

  return {
    loc,
    lastmod: date.toISOString(),
  }
}

export function toNewsSitemapEntry(
  path: string,
  title: string,
  publishedAt: Date | string,
): NewsSitemapEntry | null {
  const date = publishedAt instanceof Date ? publishedAt : new Date(publishedAt)
  if (Number.isNaN(date.getTime()))
    return null

  const trimmedTitle = title.trim()
  if (!trimmedTitle)
    return null

  const loc = path.startsWith('http') ? path : `${siteOrigin()}${path.startsWith('/') ? path : `/${path}`}`
  return {
    loc,
    title: trimmedTitle,
    publicationDate: date.toISOString(),
  }
}

export function xmlEscape(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\'', '&apos;')
}

export function buildUrlsetXml(entries: SitemapEntry[]): string {
  const urls = entries.map((entry) => {
    const lastmod = entry.lastmod ? `\n    <lastmod>${xmlEscape(entry.lastmod)}</lastmod>` : ''
    return `  <url>\n    <loc>${xmlEscape(entry.loc)}</loc>${lastmod}\n  </url>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

/** Google News sitemap: https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap */
export function buildNewsUrlsetXml(entries: NewsSitemapEntry[]): string {
  const urls = entries.map((entry) => {
    return [
      '  <url>',
      `    <loc>${xmlEscape(entry.loc)}</loc>`,
      '    <news:news>',
      '      <news:publication>',
      `        <news:name>${xmlEscape(NEWS_PUBLICATION_NAME)}</news:name>`,
      `        <news:language>${xmlEscape(NEWS_PUBLICATION_LANGUAGE)}</news:language>`,
      '      </news:publication>',
      `      <news:publication_date>${xmlEscape(entry.publicationDate)}</news:publication_date>`,
      `      <news:title>${xmlEscape(entry.title)}</news:title>`,
      '    </news:news>',
      '  </url>',
    ].join('\n')
  })
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '    xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

export function buildSitemapIndexXml(sitemaps: SitemapEntry[]): string {
  const items = sitemaps.map((entry) => {
    const lastmod = entry.lastmod ? `\n    <lastmod>${xmlEscape(entry.lastmod)}</lastmod>` : ''
    return `  <sitemap>\n    <loc>${xmlEscape(entry.loc)}</loc>${lastmod}\n  </sitemap>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join('\n')}\n</sitemapindex>\n`
}

export function chunkEntries<T>(items: T[], size: number): T[][] {
  if (items.length <= size)
    return [items]
  const chunks: T[][] = []
  for (let i = 0; i < items.length; i += size)
    chunks.push(items.slice(i, i + size))
  return chunks
}
