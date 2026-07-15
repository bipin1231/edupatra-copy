import { eq, sql } from 'drizzle-orm'
import { articles } from '~~/server/db/schema'
import { buildImageUrl } from '#layers/base/server/utils/imageUrl'

export type RelatedArticle = {
  slug: string
  title: string
  publishedAt: string | null
  headerImage: string | null
  featureImage: string | null
  /** First 250 characters from `articles.content` (simple substring). */
  contentPreview: string | null
}

export type RelatedPagination = {
  page: number
  size: number
  count: number
  pages: number
}

export type RelatedResponse = {
  results: RelatedArticle[]
  pagination: RelatedPagination
}

/**
 * Returns articles related by shared taxonomy, prioritizing tag matches first,
 * then category matches as a fallback signal.
 */
export async function fetchRelatedArticlesByCategoryFromSlug(
  articleSlug: string,
  page: number,
  pageSize = 10,
): Promise<RelatedResponse> {
  const db = useDb()

  const size = Number.isFinite(pageSize) ? Math.max(1, Math.trunc(pageSize)) : 10
  const currentPage = Number.isFinite(page) ? Math.max(1, Math.trunc(page)) : 1
  const offset = (currentPage - 1) * size

  const articleRow = await db
    .select({ id: articles.id })
    .from(articles)
    .where(eq(articles.slug, articleSlug))
    .limit(1)

  if (!articleRow[0]) {
    return {
      results: [],
      pagination: { page: currentPage, size, count: 0, pages: 0 },
    }
  }

  const articleId = articleRow[0].id

  const relatedQuery = sql`
    WITH SourceTags AS (
      SELECT tag_id
      FROM articles_to_tags
      WHERE article_id = ${articleId}
    ),
    SourceCategories AS (
      SELECT category_id
      FROM articles_to_categories
      WHERE article_id = ${articleId}
    ),
    RelatedScores AS (
      SELECT
        a.id,
        COUNT(DISTINCT att.tag_id) FILTER (WHERE st.tag_id IS NOT NULL) AS "tagScore",
        COUNT(DISTINCT atc.category_id) FILTER (WHERE sc.category_id IS NOT NULL) AS "categoryScore"
      FROM articles a
      LEFT JOIN articles_to_tags att ON att.article_id = a.id
      LEFT JOIN SourceTags st ON st.tag_id = att.tag_id
      LEFT JOIN articles_to_categories atc ON atc.article_id = a.id
      LEFT JOIN SourceCategories sc ON sc.category_id = atc.category_id
      WHERE a.published = TRUE
        AND a.id <> ${articleId}
      GROUP BY a.id
      HAVING
        COUNT(DISTINCT att.tag_id) FILTER (WHERE st.tag_id IS NOT NULL) > 0
        OR COUNT(DISTINCT atc.category_id) FILTER (WHERE sc.category_id IS NOT NULL) > 0
    )
    SELECT
      a.slug,
      a.title,
      a.published_at AS "publishedAt",
      a.header_image AS "headerImage",
      a.feature_image AS "featureImage",
      substring(a.content from 1 for 250) AS "contentPreview"
    FROM RelatedScores rs
    INNER JOIN articles a ON a.id = rs.id
    ORDER BY
      CASE WHEN rs."tagScore" > 0 THEN 0 ELSE 1 END,
      rs."tagScore" DESC,
      rs."categoryScore" DESC,
      a.published_at DESC,
      a.created_at DESC
    LIMIT ${size}
    OFFSET ${offset};
  `

  const countQuery = sql`
    WITH SourceTags AS (
      SELECT tag_id
      FROM articles_to_tags
      WHERE article_id = ${articleId}
    ),
    SourceCategories AS (
      SELECT category_id
      FROM articles_to_categories
      WHERE article_id = ${articleId}
    ),
    RelatedScores AS (
      SELECT
        a.id,
        COUNT(DISTINCT att.tag_id) FILTER (WHERE st.tag_id IS NOT NULL) AS "tagScore",
        COUNT(DISTINCT atc.category_id) FILTER (WHERE sc.category_id IS NOT NULL) AS "categoryScore"
      FROM articles a
      LEFT JOIN articles_to_tags att ON att.article_id = a.id
      LEFT JOIN SourceTags st ON st.tag_id = att.tag_id
      LEFT JOIN articles_to_categories atc ON atc.article_id = a.id
      LEFT JOIN SourceCategories sc ON sc.category_id = atc.category_id
      WHERE a.published = TRUE
        AND a.id <> ${articleId}
      GROUP BY a.id
      HAVING
        COUNT(DISTINCT att.tag_id) FILTER (WHERE st.tag_id IS NOT NULL) > 0
        OR COUNT(DISTINCT atc.category_id) FILTER (WHERE sc.category_id IS NOT NULL) > 0
    )
    SELECT COUNT(*) AS "resultCount"
    FROM RelatedScores;
  `

  const [{ rows: results }, { rows: countRows }] = await Promise.all([
    db.execute(relatedQuery),
    db.execute(countQuery),
  ])

  const resultCountRaw = (countRows as Record<string, unknown>[])[0]?.resultCount
  const resultCount = Number(resultCountRaw ?? 0)

  const pages = resultCount === 0 ? 0 : Math.ceil(resultCount / size)

  return {
    results: (results as unknown as RelatedArticle[]).map(article => ({
      ...article,
      headerImage: buildImageUrl(article.headerImage),
      featureImage: buildImageUrl(article.featureImage),
    })),
    pagination: {
      page: currentPage,
      size,
      count: resultCount,
      pages,
    },
  }
}
