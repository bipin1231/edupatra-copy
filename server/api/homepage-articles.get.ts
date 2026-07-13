import { articles, articlesToCategories, categories } from '~~/server/db/schema'
import { and, desc, eq, lt } from 'drizzle-orm'

const LATEST_ARTICLES_COUNT = 7
const ARTICLES_PER_CATEGORY = 6

function publishedArticlesFilter() {
  return and(
    eq(articles.published, true),
    lt(articles.createdAt, new Date()),
  )
}

export default defineEventHandler(async () => {
  const db = useDb()

  const allArticles = await db.select({
    id: articles.id,
    slug: articles.slug,
    title: articles.title,
    featureImage: articles.featureImage,
    thumbnail: articles.thumbnail,
    publishedAt: articles.publishedAt,
    createdAt: articles.createdAt,
    categoryId: articlesToCategories.categoryId,
    categorySlug: categories.slug,
    categoryName: categories.name,
  })
    .from(articles)
    .leftJoin(articlesToCategories, eq(articles.id, articlesToCategories.articleId))
    .leftJoin(categories, eq(articlesToCategories.categoryId, categories.id))
    .where(publishedArticlesFilter())
    .orderBy(desc(articles.createdAt))

  const latestArticles = allArticles.slice(0, LATEST_ARTICLES_COUNT)
  const latestIds = new Set(latestArticles.map(article => article.id))

  const articlesByCategory = new Map<number | null, typeof allArticles>()
  for (const article of allArticles) {
    if (latestIds.has(article.id)) {
      continue
    }
    const key = article.categoryId ?? -1
    const bucket = articlesByCategory.get(key) ?? []
    if (bucket.length < ARTICLES_PER_CATEGORY) {
      bucket.push(article)
      articlesByCategory.set(key, bucket)
    }
  }

  const categoryArticles = Array.from(articlesByCategory.values()).flat()
  const combined = [...latestArticles, ...categoryArticles]

  return combined.map(article => ({
    slug: article.slug,
    title: article.title,
    featureImage: article.featureImage || article.thumbnail,
    publishedAt: (article.publishedAt || article.createdAt)?.getTime() ?? Date.now(),
    categorySlug: article.categorySlug || '',
    categoryName: article.categoryName || 'Uncategorized',
  }))
})
