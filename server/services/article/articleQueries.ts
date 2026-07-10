import {
  articles,
  articlesToAuthors,
  articlesToCategories,
  articlesToTags,
  authors,
  categories,
  tags,
} from '~~/server/db/schema'
import {
  and,
  desc,
  eq,
  inArray,
  lt,
  ne,
  or,
  sql,
} from 'drizzle-orm'
import type { DbType } from '#layers/base/server/utils/db'
import { getCategoryIdsBySlugWithDescendants } from '#layers/base/server/utils/categoryTree'

function publishedArticlesFilter() {
  return and(
    eq(articles.published, true),
    lt(articles.createdAt, new Date()),
  )
}

export function articleListSelect() {
  return {
    title: articles.title,
    slug: articles.slug,
    excerpt: articles.excerpt,
    bsDate: articles.bsDate,
    thumbnail: articles.thumbnail,
    featureImage: articles.featureImage,
    createdAt: articles.createdAt,
    publishedAt: articles.publishedAt,
    hideAuthorName: articles.hideAuthorName,
    authorId: articles.authorId,
    authorName: authors.name,
    authorSlug: authors.slug,
    authorHideName: authors.hideAuthorName,
  }
}

export function getPublishedArticlesQuery(db: DbType) {
  return db.select(articleListSelect())
    .from(articles)
    .leftJoin(authors, eq(articles.authorId, authors.id))
    .where(publishedArticlesFilter())
    .orderBy(desc(articles.createdAt))
}

export function getArticlesByCategorySlugQuery(db: DbType, categorySlug: string) {
  return db.select(articleListSelect())
    .from(articles)
    .innerJoin(articlesToCategories, eq(articles.id, articlesToCategories.articleId))
    .innerJoin(categories, eq(articlesToCategories.categoryId, categories.id))
    .leftJoin(authors, eq(articles.authorId, authors.id))
    .where(and(publishedArticlesFilter(), eq(categories.slug, categorySlug)))
    .orderBy(desc(articles.createdAt))
}

export function getArticlesByCategoryIdsQuery(db: DbType, categoryIds: number[]) {
  if (!categoryIds.length) {
    return db.select(articleListSelect())
      .from(articles)
      .leftJoin(authors, eq(articles.authorId, authors.id))
      .where(sql`1 = 0`)
  }

  return db.select(articleListSelect())
    .from(articles)
    .innerJoin(articlesToCategories, eq(articles.id, articlesToCategories.articleId))
    .leftJoin(authors, eq(articles.authorId, authors.id))
    .where(and(
      publishedArticlesFilter(),
      inArray(articlesToCategories.categoryId, categoryIds),
    ))
    .orderBy(desc(articles.createdAt))
}

export function getArticlesByTagSlugQuery(db: DbType, tagSlug: string) {
  return db.select(articleListSelect())
    .from(articles)
    .innerJoin(articlesToTags, eq(articles.id, articlesToTags.articleId))
    .innerJoin(tags, eq(articlesToTags.tagId, tags.id))
    .leftJoin(authors, eq(articles.authorId, authors.id))
    .where(and(publishedArticlesFilter(), eq(tags.slug, tagSlug)))
    .orderBy(desc(articles.createdAt))
}

export function getArticlesByAuthorSlugQuery(db: DbType, authorSlug: string) {
  return db.select(articleListSelect())
    .from(articles)
    .innerJoin(authors, eq(articles.authorId, authors.id))
    .where(and(
      publishedArticlesFilter(),
      eq(authors.slug, authorSlug),
      eq(authors.hideAuthorName, false),
      eq(articles.hideAuthorName, false),
    ))
    .orderBy(desc(articles.createdAt))
}

export async function getArticleBySlug(db: DbType, slug: string) {
  const [article] = await db.select().from(articles).where(eq(articles.slug, slug)).limit(1)
  if (!article || !article.published) {
    return null
  }
  return article
}

export async function getArticleRelations(db: DbType, articleId: number) {
  const [tagsResult, categoriesResult, authorsResult, authorResult] = await Promise.all([
    db.select({ name: tags.name, slug: tags.slug })
      .from(tags)
      .innerJoin(articlesToTags, eq(tags.id, articlesToTags.tagId))
      .where(eq(articlesToTags.articleId, articleId)),
    db.select({ name: categories.name, slug: categories.slug, description: categories.description, image: categories.image })
      .from(categories)
      .innerJoin(articlesToCategories, eq(categories.id, articlesToCategories.categoryId))
      .where(eq(articlesToCategories.articleId, articleId)),
    db.select({ name: authors.name, slug: authors.slug, description: authors.description, image: authors.image })
      .from(authors)
      .innerJoin(articlesToAuthors, eq(authors.id, articlesToAuthors.authorId))
      .where(eq(articlesToAuthors.articleId, articleId)),
    db.select({ name: authors.name, slug: authors.slug, hideAuthorName: authors.hideAuthorName })
      .from(authors)
      .innerJoin(articles, eq(authors.id, articles.authorId))
      .where(eq(articles.id, articleId))
      .limit(1),
  ])

  return {
    tags: tagsResult,
    categories: categoriesResult,
    authors: authorsResult,
    author: authorResult[0] ?? null,
  }
}

export async function getRecommendedArticles(db: DbType, articleId: number, categoryIds: number[]) {
  const baseFilter = and(
    publishedArticlesFilter(),
    ne(articles.id, articleId),
    sql`COALESCE(${articles.thumbnail}, ${articles.featureImage}, '') != ''`,
  )

  let related: Awaited<ReturnType<typeof getPublishedArticlesQuery>> = []
  if (categoryIds.length) {
    related = await db.select(articleListSelect())
      .from(articles)
      .innerJoin(articlesToCategories, eq(articles.id, articlesToCategories.articleId))
      .leftJoin(authors, eq(articles.authorId, authors.id))
      .where(and(baseFilter, inArray(articlesToCategories.categoryId, categoryIds)))
      .orderBy(desc(articles.createdAt))
      .limit(2)
  }

  const relatedIds = related.map(item => item.slug)
  const freshQuery = db.select(articleListSelect())
    .from(articles)
    .leftJoin(authors, eq(articles.authorId, authors.id))
    .where(baseFilter)
    .orderBy(desc(articles.createdAt))
    .limit(10)

  const freshCandidates = await freshQuery
  const fresh = freshCandidates
    .filter(item => !relatedIds.includes(item.slug))
    .slice(0, 2)

  return { related, fresh }
}

export function searchArticlesQuery(db: DbType, searchTerm: string) {
  const trimmedSearch = searchTerm.trim()
  if (!trimmedSearch) {
    return db.select(articleListSelect())
      .from(articles)
      .leftJoin(authors, eq(articles.authorId, authors.id))
      .where(sql`1 = 0`)
  }

  const searchPattern = `%${trimmedSearch}%`
  return db.select(articleListSelect())
    .from(articles)
    .leftJoin(authors, eq(articles.authorId, authors.id))
    .where(and(
      publishedArticlesFilter(),
      or(
        sql`${articles.title} LIKE ${searchPattern}`,
        sql`${articles.slug} LIKE ${searchPattern}`,
        sql`${articles.content} LIKE ${searchPattern}`,
      ),
    ))
    .orderBy(
      sql`CASE
        WHEN ${articles.title} LIKE ${searchPattern} THEN 0
        WHEN ${articles.slug} LIKE ${searchPattern} THEN 1
        ELSE 2
      END`,
      desc(articles.createdAt),
    )
}

export async function getPinnedArticles(db: DbType) {
  return db.select(articleListSelect())
    .from(articles)
    .leftJoin(authors, eq(articles.authorId, authors.id))
    .where(and(publishedArticlesFilter(), eq(articles.pinned, true)))
    .orderBy(desc(articles.createdAt))
}

export async function getLatestArticles(db: DbType, limit: number, excludeIds: number[] = [], withThumbnailOnly = false) {
  const filters = [publishedArticlesFilter()]
  if (excludeIds.length) {
    filters.push(sql`${articles.id} NOT IN (${sql.join(excludeIds.map(id => sql`${id}`), sql`, `)})`)
  }
  if (withThumbnailOnly) {
    filters.push(sql`COALESCE(${articles.thumbnail}, ${articles.featureImage}, '') != ''`)
  }

  return db.select(articleListSelect())
    .from(articles)
    .leftJoin(authors, eq(articles.authorId, authors.id))
    .where(and(...filters))
    .orderBy(desc(articles.createdAt))
    .limit(limit)
}

export async function getImagelessArticles(db: DbType, limit: number, excludeIds: number[] = []) {
  const filters = [
    publishedArticlesFilter(),
    sql`COALESCE(${articles.thumbnail}, ${articles.featureImage}, '') = ''`,
  ]
  if (excludeIds.length) {
    filters.push(sql`${articles.id} NOT IN (${sql.join(excludeIds.map(id => sql`${id}`), sql`, `)})`)
  }

  return db.select(articleListSelect())
    .from(articles)
    .leftJoin(authors, eq(articles.authorId, authors.id))
    .where(and(...filters))
    .orderBy(desc(articles.createdAt))
    .limit(limit)
}

export async function getArticlesByCategorySlug(db: DbType, categorySlug: string, limit: number) {
  return db.select(articleListSelect())
    .from(articles)
    .innerJoin(articlesToCategories, eq(articles.id, articlesToCategories.articleId))
    .innerJoin(categories, eq(articlesToCategories.categoryId, categories.id))
    .leftJoin(authors, eq(articles.authorId, authors.id))
    .where(and(publishedArticlesFilter(), eq(categories.slug, categorySlug)))
    .orderBy(desc(articles.createdAt))
    .limit(limit)
}

export async function getArticlesByTagId(db: DbType, tagId: number, limit: number) {
  return db.select(articleListSelect())
    .from(articles)
    .innerJoin(articlesToTags, eq(articles.id, articlesToTags.articleId))
    .leftJoin(authors, eq(articles.authorId, authors.id))
    .where(and(publishedArticlesFilter(), eq(articlesToTags.tagId, tagId)))
    .orderBy(desc(articles.createdAt))
    .limit(limit)
}

export async function getHomepageArticles(db: DbType) {
  const LATEST_ARTICLES_COUNT = 7
  const ARTICLES_PER_CATEGORY = 6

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
}
