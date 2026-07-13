import { sql } from 'drizzle-orm'

export type HomeResultItem = {
  slug: string
  title: string
  excerpt: string | null
  categorySlug: string
  categoryName: string
  subcategorySlug: string | null
  subcategoryName: string | null
  featureImage: string | null
  byline: string | null
  /** True for Multimedia when `feature_content` is set (embed / video block). */
  hasFeaturedContent: boolean
}

/** Per category in the Reviews / Opinion-Editorial / Climate / Multimedia block (after top latest; UI order is set in `index.vue`). */
const ARTICLES_PER_CATEGORY = 4

function pick(row: Record<string, unknown>, ...keys: string[]): unknown {
  for (const k of keys) {
    const v = row[k]
    if (v !== undefined && v !== null)
      return v
  }
  return undefined
}

function toBool(v: unknown): boolean {
  if (v === true || v === 1)
    return true
  if (v === false || v === 0)
    return false
  if (typeof v === 'string')
    return v === 't' || v.toLowerCase() === 'true'
  return Boolean(v)
}

function normalizeHomeRow(row: Record<string, unknown>): HomeResultItem {
  const str = (v: unknown): string | null => {
    if (v == null)
      return null
    const s = String(v).trim()
    return s.length ? s : null
  }

  return {
    slug: String(pick(row, 'slug') ?? ''),
    title: String(pick(row, 'title') ?? ''),
    excerpt: str(pick(row, 'excerpt')),
    categorySlug: str(pick(row, 'categorySlug', 'category_slug')) ?? '',
    categoryName: str(pick(row, 'categoryName', 'category_name')) ?? 'Uncategorized',
    subcategorySlug: str(pick(row, 'subcategorySlug', 'subcategory_slug')),
    subcategoryName: str(pick(row, 'subcategoryName', 'subcategory_name')),
    featureImage: str(pick(row, 'featureImage', 'feature_image')),
    byline: str(pick(row, 'byline')),
    hasFeaturedContent: toBool(pick(row, 'hasFeaturedContent', 'has_featured_content')),
  }
}

export async function fetchHomepageArticles(latestArticlesCount: number): Promise<HomeResultItem[]> {
  const rawQuery = sql`
WITH RawBase AS (
  SELECT
    a.id,
    a.slug,
    a.title,
    a.excerpt AS "excerpt",
    a.feature_image AS "featureImage",
    a.published_at AS "publishedAt",
    a.byline,
    a.feature_content,
    c.slug AS "categorySlug",
    c.name AS "categoryName",
    pc.name AS "parentCategoryName",
    CASE
      WHEN c.name = 'Reviews' THEN 0
      WHEN c.name IN ('Opinion', 'Editorial') OR pc.name = 'Opinion' THEN 1
      WHEN c.name = 'Climate' THEN 2
      WHEN c.name = 'Multimedia' THEN 3
      ELSE 9
    END AS cat_priority
  FROM articles a
  LEFT JOIN articles_to_categories ac ON ac.article_id = a.id
  LEFT JOIN categories c ON c.id = ac.category_id
  LEFT JOIN categories pc ON pc.id = c.parent_id
  WHERE a.published = true AND c.name != 'Economy'
),

-- Deduplicate articles with multiple categories by keeping the most specific/priority category
BaseArticles AS (
  SELECT
    id, slug, title, "excerpt", "featureImage", "publishedAt", byline, feature_content, "categorySlug", "categoryName", "parentCategoryName"
  FROM (
    SELECT 
      rb.*, 
      ROW_NUMBER() OVER (PARTITION BY rb.id ORDER BY rb.cat_priority ASC) as rn
    FROM RawBase rb
  ) ranked
  WHERE rn = 1
),

-- 1. Get the explicit Top News items
TopNews AS (
  SELECT
    ba.*,
    htn."order" AS sort_order
  FROM homepage_top_news htn
  JOIN BaseArticles ba ON ba.id = htn.article_id
  WHERE htn."order" < ${latestArticlesCount}
),

-- 2. Get Latest articles that aren't in Top News and aren't Economy
LatestArticles AS (
  SELECT * FROM TopNews
  UNION ALL
  SELECT * FROM (
    SELECT 
      ba.*,
      (SELECT COUNT(*) FROM TopNews) + 
        ROW_NUMBER() OVER (ORDER BY ba."publishedAt" DESC) - 1 as sort_order
    FROM BaseArticles ba
    WHERE NOT EXISTS (SELECT 1 FROM TopNews tn WHERE tn.id = ba.id)
      AND ba."categoryName" NOT IN ('Economy')
  ) AS sub
  WHERE sort_order < ${latestArticlesCount}
),

-- 3. Get the specific category blocks
CategoryRanked AS (
  SELECT
    ba.*,
    CASE
      WHEN ba."categoryName" = 'Reviews' THEN 0
      WHEN ba."categoryName" IN ('Opinion', 'Editorial') OR ba."parentCategoryName" = 'Opinion' THEN 1
      WHEN ba."categoryName" = 'Climate' THEN 2
      WHEN ba."categoryName" = 'Multimedia' THEN 3
      ELSE 9
    END AS category_sort,
    CASE
      WHEN ba."categoryName" IN ('Opinion', 'Editorial') OR ba."parentCategoryName" = 'Opinion' THEN 'Opinion/Editorial'
      ELSE ba."categoryName"
    END AS category_group,
    ROW_NUMBER() OVER (
      PARTITION BY CASE
        WHEN ba."categoryName" IN ('Opinion', 'Editorial') OR ba."parentCategoryName" = 'Opinion' THEN 'Opinion/Editorial'
        ELSE ba."categoryName"
      END
      ORDER BY ba."publishedAt" DESC
    ) AS category_rn
  FROM BaseArticles ba
  WHERE (
      ba."categoryName" IN ('Reviews', 'Opinion', 'Editorial', 'Climate', 'Multimedia')
      OR ba."parentCategoryName" = 'Opinion'
    )
    -- Exclude articles already featured in the LatestArticles block
    AND NOT EXISTS (SELECT 1 FROM LatestArticles l WHERE l.id = ba.id)
),

CategoryLimited AS (
  SELECT
    id, slug, title, "excerpt", "featureImage",
    CASE
      WHEN category_group = 'Opinion/Editorial' THEN 'opinion'
      ELSE "categorySlug"
    END AS "categorySlug",
    category_group AS "categoryName",
    CASE
      WHEN category_group = 'Opinion/Editorial' THEN "categorySlug"
      ELSE NULL
    END AS "subcategorySlug",
    CASE
      WHEN category_group = 'Opinion/Editorial' THEN "categoryName"
      ELSE NULL
    END AS "subcategoryName",
    byline,
    feature_content,
    (1000 + (category_sort * 100) + category_rn) AS sort_order
  FROM CategoryRanked
  WHERE category_rn <= ${ARTICLES_PER_CATEGORY}
),

FinalUnion AS (
  SELECT id, slug, title, "excerpt", "featureImage", "categorySlug", "categoryName", NULL AS "subcategorySlug", NULL AS "subcategoryName", byline, feature_content, sort_order FROM LatestArticles
  UNION ALL
  SELECT id, slug, title, "excerpt", "featureImage", "categorySlug", "categoryName", "subcategorySlug", "subcategoryName", byline, feature_content, sort_order FROM CategoryLimited
),

AuthorLines AS (
  SELECT
    aa.article_id,
    string_agg(au.name, ', ' ORDER BY aa.author_id) AS author_line
  FROM articles_to_authors aa
  JOIN authors au ON au.id = aa.author_id
  GROUP BY aa.article_id
)

SELECT
  f.slug,
  f.title,
  f."excerpt",
  f."featureImage",
  f."categorySlug",
  f."categoryName",
  f."subcategorySlug",
  f."subcategoryName",
  COALESCE(NULLIF(TRIM(f.byline), ''), al.author_line) AS byline,
  (
    f."categoryName" = 'Multimedia'
    AND f.feature_content IS NOT NULL
    AND BTRIM(f.feature_content) <> ''
  ) AS "hasFeaturedContent"
FROM FinalUnion f
LEFT JOIN AuthorLines al ON al.article_id = f.id
ORDER BY sort_order;
`

  const { rows } = await useDb().execute(rawQuery)
  return (rows as Record<string, unknown>[]).map(normalizeHomeRow)
}
