import { sql } from 'drizzle-orm'
import { articles } from '~~/server/db/schema'

/**
 * Image path for an article card in listings (homepage, category, tag, author, …).
 *
 * Prefers the uploaded thumbnail, then the feature image, treating blank strings as
 * missing, so every listing shows the same image for the same article. When both are
 * missing this is null and the card components render the generated SVG (`articleThumb`).
 * Returns the raw media path; pass it through `buildImageUrl` (or a CDN helper) as usual.
 */
export function articleCardImageSql() {
  return sql<string | null>`coalesce(nullif(btrim(${articles.thumbnail}), ''), nullif(btrim(${articles.featureImage}), ''))`
    .as('featureImage')
}
