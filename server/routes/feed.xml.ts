import { articles } from '~~/server/db/schema'
import { resolveArticleUrl } from '#layers/base/server/utils/excerpt'
import { stripHtml } from '#layers/base/server/utils/excerpt'
import { and, desc, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const db = useDb()
  const publishedArticles = await db.select({
    title: articles.title,
    slug: articles.slug,
    excerpt: articles.excerpt,
  })
    .from(articles)
    .where(eq(articles.published, true))
    .orderBy(desc(articles.publishedAt))
    .limit(25)

  const siteUrl = (process.env.NUXT_PUBLIC_BASE_URL || 'https://edupatra.com').replace(/\/+$/, '')

  const items = publishedArticles.map(article => `
    <item>
      <title><![CDATA[${article.title}]]></title>
      <link>${resolveArticleUrl(article.slug)}</link>
      <guid>${resolveArticleUrl(article.slug)}</guid>
      <description><![CDATA[${stripHtml(article.excerpt || '')}]]></description>
    </item>`).join('')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Edupatra - Education News from Nepal</title>
    <link>${siteUrl}/feed/</link>
    <description>Latest news and stories on Education in Nepal.</description>
    ${items}
  </channel>
</rss>`

  setHeader(event, 'content-type', 'application/rss+xml; charset=utf-8')
  return xml
})
