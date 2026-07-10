import { sql } from 'drizzle-orm'

type HomeResultItem = {
  slug: string
  title: string
  categorySlug: string
  categoryName: string
  featureImage: string | null
  publishedAt: number
}

const LATEST_ARTICLES_COUNT = 7
const ARTICLES_PER_CATEGORY = 6

export default defineEventHandler(async () => {
  const rawQuery = sql`
    WITH AllArticles AS (
      SELECT
        a.id,
        a.slug,
        a.title,
        a.feature_image as "featureImage",
        (EXTRACT(EPOCH FROM a.published_at) * 1000)::bigint as "publishedAt",
        a.created_at as "createdAt",
        ac.category_id as "categoryId",
        COALESCE(c.slug, '') as "categorySlug",
        COALESCE(c.name, 'Uncategorized') as "categoryName",
        ROW_NUMBER() OVER (ORDER BY a.created_at DESC) AS "globalRn"
      FROM articles a
      LEFT JOIN articles_to_categories ac ON a.id = ac.article_id
      LEFT JOIN categories c ON ac.category_id = c.id
      WHERE a.published = true
    ),
    LatestArticles AS (
        SELECT id, slug, title, "featureImage", "publishedAt", "categoryId", "categorySlug", "categoryName"
        FROM AllArticles
        WHERE "globalRn" <= ${LATEST_ARTICLES_COUNT}
    ),
    ArticlesExcludingLatest AS (
        SELECT
          id, slug, title, "featureImage", "publishedAt", "categoryId", "categorySlug", "categoryName", "createdAt",
          ROW_NUMBER() OVER (PARTITION BY COALESCE("categoryId", -1) ORDER BY "createdAt" DESC) AS "categoryRn"
        FROM AllArticles
        WHERE id NOT IN (SELECT id FROM LatestArticles)
    ),
    ArticlesFromEachCategory AS (
        SELECT id, slug, title, "featureImage", "publishedAt", "categoryId", "categorySlug", "categoryName"
        FROM ArticlesExcludingLatest
        WHERE "categoryRn" <= ${ARTICLES_PER_CATEGORY}
    )
    SELECT slug, title, "featureImage", "publishedAt", "categorySlug", "categoryName" FROM LatestArticles
    UNION ALL
    SELECT slug, title, "featureImage", "publishedAt", "categorySlug", "categoryName" FROM ArticlesFromEachCategory;
    `

  const { rows } = await useDb().execute(rawQuery)
  return rows as HomeResultItem[]
})
