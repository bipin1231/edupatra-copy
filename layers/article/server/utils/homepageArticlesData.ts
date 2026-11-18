import { and, desc, eq, inArray, lt, notInArray, sql } from 'drizzle-orm'
import { articles, articlesToCategories, categories } from '~~/server/db/schema'
import { buildImageUrl } from '#layers/base/server/utils/imageUrl'

export type HomeArticle = {
  slug: string
  title: string
  excerpt: string | null
  featureImage: string | null
  publishedAt: string | null
  categorySlug: string
  categoryName: string
  byline: string | null
  hasFeaturedContent: boolean
}

export type HomepageArticlesResponse = {
  topNews: HomeArticle[]
  nextSix: HomeArticle[]
  vichar: { categorySlug: string, categoryName: string, articles: HomeArticle[] }
  categories: { categorySlug: string, categoryName: string, articles: HomeArticle[] }[]
}

const TOP_NEWS_LIMIT = 10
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

const RESERVED_HOME_CATEGORY_SLUGS = [
  VICHAR_SLUG,
  ...HOME_CATEGORIES.map(category => category.slug),
] as const

const RESERVED_SECTION_ORDER = [
  { slug: VICHAR_SLUG, count: VICHAR_COUNT },
  ...HOME_CATEGORIES.map(category => ({ slug: category.slug, count: CATEGORY_ARTICLE_COUNT })),
] as const

const RESERVED_FETCH_CAP = VICHAR_COUNT + CATEGORY_ARTICLE_COUNT * HOME_CATEGORIES.length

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
  byline: string | null
  hasFeaturedContent: boolean
}

type FetchLatestArticlesOptions = {
  excludeReservedHomeCategories?: boolean
}

const articleRowColumns = {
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
  byline: articles.byline,
  hasFeaturedContent: sql<boolean>`nullif(btrim(${articles.featureContent}), '') is not null`.as('hasFeaturedContent'),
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
    featureImage: buildImageUrl(row.featureImage || row.thumbnail || null),
    publishedAt: date ? date.toISOString() : null,
    categorySlug: row.categorySlug || '',
    categoryName: row.categoryName || 'Uncategorized',
    byline: row.byline,
    hasFeaturedContent: row.hasFeaturedContent,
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

function reservedHomeCategoryArticleIds(db: ReturnType<typeof useDb>) {
  return db
    .selectDistinct({ articleId: articlesToCategories.articleId })
    .from(articlesToCategories)
    .innerJoin(categories, eq(articlesToCategories.categoryId, categories.id))
    .where(inArray(categories.slug, [...RESERVED_HOME_CATEGORY_SLUGS]))
}

async function fetchCategoryNamesBySlug(
  db: ReturnType<typeof useDb>,
  slugs: readonly string[],
) {
  const rows = await db.select({
    slug: categories.slug,
    name: categories.name,
  })
    .from(categories)
    .where(inArray(categories.slug, [...slugs]))

  return new Map(rows.map(category => [category.slug, category.name]))
}

async function fetchLatestArticles(
  db: ReturnType<typeof useDb>,
  limit: number,
  excludedIds: number[],
  options?: FetchLatestArticlesOptions,
): Promise<ArticleRow[]> {
  const conditions = [publishedArticlesFilter()]
  const exclude = excludeFilter(excludedIds)
  if (exclude)
    conditions.push(exclude)

  if (options?.excludeReservedHomeCategories) {
    conditions.push(notInArray(articles.id, reservedHomeCategoryArticleIds(db)))
  }

  const fetchLimit = limit * 2

  const rows = await db.select(articleRowColumns)
    .from(articles)
    .leftJoin(articlesToCategories, eq(articles.id, articlesToCategories.articleId))
    .leftJoin(categories, eq(articlesToCategories.categoryId, categories.id))
    .where(and(...conditions))
    .orderBy(desc(articles.publishedAt), desc(articles.createdAt))
    .limit(fetchLimit)

  return dedupeByArticleId(rows).slice(0, limit)
}

async function fetchNextGridArticles(
  db: ReturnType<typeof useDb>,
  excludedIds: number[],
): Promise<ArticleRow[]> {
  return fetchLatestArticles(db, NEXT_GRID_COUNT, excludedIds, {
    excludeReservedHomeCategories: true,
  })
}

async function fetchTopNewsArticles(db: ReturnType<typeof useDb>): Promise<ArticleRow[]> {
  const rows = await db.select(articleRowColumns)
    .from(articles)
    .leftJoin(articlesToCategories, eq(articles.id, articlesToCategories.articleId))
    .leftJoin(categories, eq(articlesToCategories.categoryId, categories.id))
    .where(and(
      publishedArticlesFilter(),
      eq(articles.pinned, true),
    ))
    .orderBy(desc(articles.publishedAt), desc(articles.createdAt))
    .limit(TOP_NEWS_LIMIT)

  return dedupeByArticleId(rows).slice(0, TOP_NEWS_LIMIT)
}

async function fetchLatestArticlesInCategory(
  db: ReturnType<typeof useDb>,
  categorySlug: string,
  limit: number,
  excludedIds: number[],
): Promise<ArticleRow[]> {
  const conditions = [publishedArticlesFilter()]
  const exclude = excludeFilter(excludedIds)
  if (exclude)
    conditions.push(exclude)

  const rows = await db.select(articleRowColumns)
    .from(articles)
    .innerJoin(articlesToCategories, eq(articles.id, articlesToCategories.articleId))
    .innerJoin(categories, and(
      eq(articlesToCategories.categoryId, categories.id),
      eq(categories.slug, categorySlug),
    ))
    .where(and(...conditions))
    .orderBy(desc(articles.publishedAt), desc(articles.createdAt))
    .limit(limit)

  return dedupeByArticleId(rows)
}

async function fetchReservedCategoryCandidates(
  db: ReturnType<typeof useDb>,
  excludedTopNewsIds: number[],
): Promise<Map<string, ArticleRow[]>> {
  const entries = await Promise.all(
    RESERVED_SECTION_ORDER.map(async (section) => {
      const rows = await fetchLatestArticlesInCategory(
        db,
        section.slug,
        RESERVED_FETCH_CAP,
        excludedTopNewsIds,
      )
      return [section.slug, rows] as const
    }),
  )
  return new Map(entries)
}

function assignReservedSections(
  candidatesBySlug: Map<string, ArticleRow[]>,
): Map<string, ArticleRow[]> {
  const usedArticleIds = new Set<number>()
  const sectionsBySlug = new Map<string, ArticleRow[]>()

  for (const section of RESERVED_SECTION_ORDER) {
    const candidates = candidatesBySlug.get(section.slug) ?? []
    const picked: ArticleRow[] = []
    for (const row of candidates) {
      if (picked.length >= section.count)
        break
      if (usedArticleIds.has(row.id))
        continue
      usedArticleIds.add(row.id)
      picked.push(row)
    }
    sectionsBySlug.set(section.slug, picked)
  }

  return sectionsBySlug
}

export async function fetchHomepageArticles(): Promise<HomepageArticlesResponse> {
  const db = useDb()

  const [pinnedArticleRows, categoryNameBySlug] = await Promise.all([
    fetchTopNewsArticles(db),
    fetchCategoryNamesBySlug(db, RESERVED_HOME_CATEGORY_SLUGS),
  ])

  const topNewsArticleRows = pinnedArticleRows.length > 0
    ? pinnedArticleRows
    : await fetchLatestArticles(db, TOP_NEWS_FALLBACK_COUNT, [])

  const topNewsIds = topNewsArticleRows.map(row => row.id)

  const [nextSixRows, reservedCandidatesBySlug] = await Promise.all([
    fetchNextGridArticles(db, topNewsIds),
    fetchReservedCategoryCandidates(db, topNewsIds),
  ])

  const reservedSectionsBySlug = assignReservedSections(reservedCandidatesBySlug)
  const vicharRows = reservedSectionsBySlug.get(VICHAR_SLUG) ?? []

  const categorySections = HOME_CATEGORIES.map(homeCategory => ({
    categorySlug: homeCategory.slug,
    categoryName: categoryNameBySlug.get(homeCategory.slug) ?? homeCategory.name,
    articles: (reservedSectionsBySlug.get(homeCategory.slug) ?? []).map(serializeArticle),
  }))

  return {
    topNews: topNewsArticleRows.map(serializeArticle),
    nextSix: nextSixRows.map(serializeArticle),
    vichar: {
      categorySlug: VICHAR_SLUG,
      categoryName: categoryNameBySlug.get(VICHAR_SLUG) ?? 'विचार',
      articles: vicharRows.map(serializeArticle),
    },
    categories: categorySections,
  }
}
