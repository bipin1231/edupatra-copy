import { getPublishedArticlesQuery } from '#layers/article/server/services/articleQueries'
import { resolveArticleUrl } from '#layers/base/server/utils/excerpt'
import { stripHtml } from '#layers/base/server/utils/excerpt'

export default defineEventHandler(async (event) => {
  const db = useDb()
  const articles = await getPublishedArticlesQuery(db).limit(25)
  const siteUrl = (process.env.NUXT_PUBLIC_BASE_URL || 'https://edupatra.com').replace(/\/+$/, '')

  const items = articles.map(article => `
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
