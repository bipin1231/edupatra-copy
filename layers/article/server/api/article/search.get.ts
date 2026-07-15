import { articles } from '~~/server/db/schema'
import { and, desc, eq, or, sql } from 'drizzle-orm'
import { resolvePaginatedImageFields } from '#layers/base/server/utils/imageUrl'

/** Toggle in code: true => fast title-only search, false => weighted full search. */
const TITLE_ONLY_SEARCH = true

/** Escape `%`, `_`, and `\` for use in `ILIKE ... ESCAPE '\\'`. */
function escapeLikePattern(value: string): string {
  return value.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_')
}

export default defineEventHandler(async (event) => {
  const queryParams = getQuery(event)
  const searchTerm = queryParams.q as string

  if (!searchTerm || typeof searchTerm !== 'string' || searchTerm.trim().length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Search query parameter "q" is required',
    })
  }

  const db = useDb()
  const trimmedSearch = searchTerm.trim()
  const ilikePattern = `%${escapeLikePattern(trimmedSearch)}%`

  // Fast path: title-only search (very quick, minimal ranking logic).
  if (TITLE_ONLY_SEARCH) {
    const query = db.select({
      title: articles.title,
      slug: articles.slug,
      excerpt: articles.excerpt,
      featureImage: articles.featureImage,
      publishedAt: articles.publishedAt,
    })
      .from(articles)
      .where(
        and(
          eq(articles.published, true),
          sql`${articles.title} ILIKE ${ilikePattern} ESCAPE '\\'`,
        ),
      )
      .orderBy(desc(articles.publishedAt))

    return resolvePaginatedImageFields(await paginateResults(query, event), ['featureImage'])
  }

  /*
   * Weighted full-text: title (A) > subtitle (B) > body (C).
   * plainto_tsquery handles tokenization; ILIKE covers substring / non-lexeme matches.
   */
  const searchDocument = sql`(
    setweight(to_tsvector('english', ${articles.title}), 'A')
    || setweight(to_tsvector('english', coalesce(${articles.subtitle}, '')), 'B')
    || setweight(to_tsvector('english', ${articles.content}), 'C')
  )`

  const textQuery = sql`plainto_tsquery('english', ${trimmedSearch})`

  const matchesFts = sql`${searchDocument} @@ ${textQuery}`

  const matchesTitle = sql`${articles.title} ILIKE ${ilikePattern} ESCAPE '\\'`
  const matchesSubtitle = sql`coalesce(${articles.subtitle}, '') ILIKE ${ilikePattern} ESCAPE '\\'`
  const matchesContent = sql`${articles.content} ILIKE ${ilikePattern} ESCAPE '\\'`

  /**
   * Relevance: title ILIKE > subtitle ILIKE > body ILIKE; then weighted FTS rank;
   * then recency.
   */
  const relevanceTier = sql`(
    CASE
      WHEN ${matchesTitle} THEN 4
      WHEN ${matchesSubtitle} THEN 3
      WHEN ${matchesContent} THEN 2
      ELSE 0
    END
  )`

  const ftsRank = sql`COALESCE(ts_rank_cd(${searchDocument}, ${textQuery}), 0)`

  const query = db.select({
    title: articles.title,
    slug: articles.slug,
    excerpt: articles.excerpt,
    featureImage: articles.featureImage,
    publishedAt: articles.publishedAt,
  })
    .from(articles)
    .where(
      and(
        eq(articles.published, true),
        or(matchesFts, matchesTitle, matchesSubtitle, matchesContent),
      ),
    )
    .orderBy(
      desc(relevanceTier),
      desc(ftsRank),
      desc(articles.publishedAt),
    )

  return resolvePaginatedImageFields(await paginateResults(query, event), ['featureImage'])
})
