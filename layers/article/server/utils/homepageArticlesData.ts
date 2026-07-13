import { and, asc, desc, eq, inArray, lt, notInArray } from 'drizzle-orm'
import { articles, articlesToCategories, categories, homepageTopNews } from '~~/server/db/schema'

export type HomeArticle = {
  slug: string
  title: string
  excerpt: string | null
  featureImage: string | null
  publishedAt: string | null
  categorySlug: string
  categoryName: string
}

export type HomepageArticlesResponse = {
  featured: HomeArticle | null
  nextSix: HomeArticle[]
  vichar: { categorySlug: string, categoryName: string, articles: HomeArticle[] }
  categories: { categorySlug: string, categoryName: string, articles: HomeArticle[] }[]
}

const TOP_NEWS_FALLBACK_COUNT = 5
const NEXT_GRID_COUNT = 6
const VICHAR_COUNT = 4
const CATEGORY_ARTICLE_COUNT = 6
const VICHAR_SLUG = 'opinion'

const HOME_CATEGORIES = [
  { slug: 'school', name: 'विद्यालय' },
  { slug: 'higher-education', name: 'उच्च शिक्षा' },
  { slug: 'teacher', name: 'शिक्षक' },
  { slug: 'miscellaneous', name: 'विविध' },
] as const

const RESERVED_HOME_CATEGORY_SLUGS = new Set([
  VICHAR_SLUG,
  ...HOME_CATEGORIES.map(category => category.slug),
])

type ArticleRow = {
  id: number
  slug: string
  title: string
  excerpt: string | null
  featureImage: string | null
  thumbnail: string | null
  publishedAt: Date | null
  createdAt: Date
  categorySlug: string | null
  categoryName: string | null
}

function publishedArticlesFilter() {
  return and(
    eq(articles.published, true),
    lt(articles.createdAt, new Date()),
  )
}

function serializeArticle(row: ArticleRow): HomeArticle {
  const date = row.publishedAt || row.createdAt
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    featureImage: row.featureImage || row.thumbnail || null,
    publishedAt: date ? date.toISOString() : null,
    categorySlug: row.categorySlug || '',
    categoryName: row.categoryName || 'Uncategorized',
  }
}

function dedupeByArticleId(rows: ArticleRow[]): ArticleRow[] {
  const seen = new Set<number>()
  const result: ArticleRow[] = []
  for (const row of rows) {
    if (seen.has(row.id))
      continue
    seen.add(row.id)
    result.push(row)
  }
  return result
}

function excludeFilter(excludedIds: number[]) {
  if (excludedIds.length === 0)
    return undefined
  return notInArray(articles.id, excludedIds)
}

async function fetchLatestArticles(
  db: ReturnType<typeof useDb>,
  limit: number,
  excludedIds: number[],
  categorySlug?: string,
): Promise<ArticleRow[]> {
  const conditions = [publishedArticlesFilter()]
  const exclude = excludeFilter(excludedIds)
  if (exclude)
    conditions.push(exclude)

  const baseSelect = {
    id: articles.id,
    slug: articles.slug,
    title: articles.title,
    excerpt: articles.excerpt,
    featureImage: articles.featureImage,
    thumbnail: articles.thumbnail,
    publishedAt: articles.publishedAt,
    createdAt: articles.createdAt,
    categorySlug: categories.slug,
    categoryName: categories.name,
  }

  const rows = categorySlug
    ? await db.select(baseSelect)
        .from(articles)
        .innerJoin(articlesToCategories, eq(articles.id, articlesToCategories.articleId))
        .innerJoin(categories, and(
          eq(articlesToCategories.categoryId, categories.id),
          eq(categories.slug, categorySlug),
        ))
        .where(and(...conditions))
        .orderBy(desc(articles.publishedAt), desc(articles.createdAt))
        .limit(limit * 3)
    : await db.select(baseSelect)
        .from(articles)
        .leftJoin(articlesToCategories, eq(articles.id, articlesToCategories.articleId))
        .leftJoin(categories, eq(articlesToCategories.categoryId, categories.id))
        .where(and(...conditions))
        .orderBy(desc(articles.publishedAt), desc(articles.createdAt))
        .limit(limit * 3)

  return dedupeByArticleId(rows).slice(0, limit)
}

async function fetchNextGridArticles(
  db: ReturnType<typeof useDb>,
  excludedIds: number[],
): Promise<ArticleRow[]> {
  const preferredRows = await fetchLatestArticles(db, NEXT_GRID_COUNT * 4, excludedIds)
  const generalRows = preferredRows.filter(row => !row.categorySlug || !RESERVED_HOME_CATEGORY_SLUGS.has(row.categorySlug))
  return generalRows.slice(0, NEXT_GRID_COUNT)
}

async function fetchTopNewsArticles(db: ReturnType<typeof useDb>): Promise<ArticleRow[]> {
  const rows = await db.select({
    id: articles.id,
    slug: articles.slug,
    title: articles.title,
    excerpt: articles.excerpt,
    featureImage: articles.featureImage,
    thumbnail: articles.thumbnail,
    publishedAt: articles.publishedAt,
    createdAt: articles.createdAt,
    categorySlug: categories.slug,
    categoryName: categories.name,
  })
    .from(homepageTopNews)
    .innerJoin(articles, eq(homepageTopNews.articleId, articles.id))
    .leftJoin(articlesToCategories, eq(articles.id, articlesToCategories.articleId))
    .leftJoin(categories, eq(articlesToCategories.categoryId, categories.id))
    .where(publishedArticlesFilter())
    .orderBy(asc(homepageTopNews.order))

  return dedupeByArticleId(rows)
}

function addExcludedIds(excludedIds: number[], rows: ArticleRow[]) {
  for (const row of rows)
    excludedIds.push(row.id)
}

export async function fetchHomepageArticles(): Promise<HomepageArticlesResponse> {
  const db = useDb()
  const excludedIds: number[] = []

  const topNewsRows = await fetchTopNewsArticles(db)
  let featured: HomeArticle | null = null

  if (topNewsRows.length > 0) {
    addExcludedIds(excludedIds, topNewsRows)
    featured = serializeArticle(topNewsRows[0]!)
  }
  else {
    const fallbackRows = await fetchLatestArticles(db, TOP_NEWS_FALLBACK_COUNT, [])
    if (fallbackRows.length > 0) {
      addExcludedIds(excludedIds, fallbackRows)
      featured = serializeArticle(fallbackRows[0]!)
    }
  }

  const nextSixRows = await fetchNextGridArticles(db, excludedIds)
  // Keep category articles for their dedicated sections below.

  const vicharRows = await fetchLatestArticles(db, VICHAR_COUNT, excludedIds, VICHAR_SLUG)
  addExcludedIds(excludedIds, vicharRows)

  const vicharCategory = await db.select({
    slug: categories.slug,
    name: categories.name,
  })
    .from(categories)
    .where(eq(categories.slug, VICHAR_SLUG))
    .limit(1)

  const categoryNameBySlug = new Map(
    (await db.select({
      slug: categories.slug,
      name: categories.name,
    })
      .from(categories)
      .where(inArray(categories.slug, HOME_CATEGORIES.map(category => category.slug))))
      .map(category => [category.slug, category.name]),
  )

  const categorySections: HomepageArticlesResponse['categories'] = []

  for (const homeCategory of HOME_CATEGORIES) {
    const categoryRows = await fetchLatestArticles(
      db,
      CATEGORY_ARTICLE_COUNT,
      excludedIds,
      homeCategory.slug,
    )
    addExcludedIds(excludedIds, categoryRows)

    categorySections.push({
      categorySlug: homeCategory.slug,
      categoryName: categoryNameBySlug.get(homeCategory.slug) ?? homeCategory.name,
      articles: categoryRows.map(serializeArticle),
    })
  }

  return {
    featured,
    nextSix: nextSixRows.map(serializeArticle),
    vichar: {
      categorySlug: vicharCategory[0]?.slug ?? VICHAR_SLUG,
      categoryName: vicharCategory[0]?.name ?? 'विचार',
      articles: vicharRows.map(serializeArticle),
    },
    categories: categorySections,
  }
}
