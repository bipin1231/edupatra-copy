/**
 * migrate-legacy-data.ts
 *
 * Merges the old Django "edupatra" DB into the new Drizzle/better-auth schema.
 * This is a MERGE, not a restore: the new DB already has live data (articles,
 * categories, users, etc.) with its own IDs, so old and new IDs must be
 * remapped, not reused.
 *
 * Usage:
 *   pnpm db:migrate-legacy                  # dry run (default — no writes)
 *   pnpm db:migrate-legacy -- --dry-run=false
 *
 * Required env (new DB, usually from .env):
 *   NUXT_DATABASE_URL
 *
 * Old DB (prompted at runtime, or pass on the command line):
 *   OLD_DB_URL=postgres://postgres:pass@localhost:5433/postgres pnpm db:migrate-legacy
 *
 * SETUP
 * -----
 * 1. Restore the OLD dump into a scratch Postgres instance:
 *      docker run -d --name old-db -e POSTGRES_PASSWORD=pass -p 5433:5432 postgres:16
 *      psql -h localhost -p 5433 -U postgres -d postgres -f edupatra_pgsql_edupatra_..._20260714-103542.sql
 *
 * 2. Take a SCRATCH COPY of your real new DB and run this against that first.
 *    Do not point NUXT_DATABASE_URL at production until you've reviewed the report.
 *
 * IDEMPOTENCY
 * -----------
 * - articles: safe to re-run. Uses `legacy_id` to skip rows already migrated.
 * - authors/categories/tags: safe to re-run. Matched by slug before inserting.
 * - notices: NOT fully idempotent (no legacy_id column exists on `notices` in
 *   the new schema). Re-running will re-check by slug, but if you edited a
 *   migrated notice's slug in the new DB it could create a duplicate.
 *   Run this once, or add a legacy_id column to notices before re-running.
 * - cartoons: plain insert, since the new tables were empty. Re-running
 *   will duplicate them — only run this part once.
 *
 * DECISIONS BAKED IN (change these if they don't match what you want):
 * - excerpt: old `excerpt` copied into both `manual_excerpt` and `excerpt`,
 *   with `generate_excerpt = false` (treats the legacy excerpt as authored,
 *   not auto-generated).
 * - published_at: set to `created_at` if the article was published, else null.
 * - slug collisions (old article slug already used in new DB, or duplicated
 *   within old data itself): suffixed with `-legacy-<old_id>` to preserve
 *   uniqueness. This WILL change the URL for those specific articles.
 * - old categories with no slug match in the new DB are created fresh with
 *   is_archived = true, so they show up in the new site's admin for review
 *   rather than silently disappearing.
 */
import * as process from 'node:process'
import * as readline from 'node:readline/promises'
import pg from 'pg'
import 'dotenv/config'

const { Pool } = pg
type PoolClient = pg.PoolClient
type Pool = pg.Pool

const BATCH = 500

interface EntityCounts {
  source: number
  matched: number
  inserted: number
  slugFixed: number
}

interface JoinCounts {
  source: number
  inserted: number
  skipped: number
  missing: number
}

interface Report {
  authors: EntityCounts
  categories: EntityCounts
  tags: EntityCounts
  articles: EntityCounts & { skipped: number }
  articleAuthors: JoinCounts
  articleCategories: JoinCounts
  articleTags: JoinCounts
  notices: EntityCounts & { skipped: number }
  noticeTags: JoinCounts
  cartoons: { source: number, inserted: number }
}

interface OldAuthor {
  id: number
  name: string
  slug: string | null
  description: string | null
  photo: string | null
  english_name: string | null
  subtitle: string | null
  hide_author_name: boolean
}

interface OldCategory {
  id: number
  name: string
  slug: string | null
  description: string | null
  image: string | null
  parent_id: number | null
  level: number
  is_news_category: boolean
  is_organization: boolean
}

interface OldTag {
  id: number
  name: string
  slug: string | null
  description: string | null
  image: string | null
  english_name: string | null
  is_organization: boolean
  is_notice_type: boolean
}

interface OldArticle {
  id: number
  title: string
  slug: string
  content: string
  published: boolean
  excerpt: string | null
  header_image: string | null
  created_at: Date
  updated_at: Date
  pinned: boolean
  hide_author_name: boolean
  author_id: number | null
  bs_date: string | null
  thumbnail: string | null
}

interface OldNotice {
  id: number
  title: string
  slug: string
  content: string
  organization_id: number | null
  published: boolean
  bs_date: string | null
  thumbnail: string | null
  created_at: Date
  updated_at: Date
}

interface OldCartoon {
  title: string
  slug: string
  image: string | null
  date: Date | null
}

interface JoinRow {
  news_id?: number
  category_id?: number
  tag_id?: number
  notice_id?: number
}

function emptyEntity(): EntityCounts {
  return { source: 0, matched: 0, inserted: 0, slugFixed: 0 }
}

function emptyJoin(): JoinCounts {
  return { source: 0, inserted: 0, skipped: 0, missing: 0 }
}

const report: Report = {
  authors: emptyEntity(),
  categories: emptyEntity(),
  tags: emptyEntity(),
  articles: { ...emptyEntity(), skipped: 0 },
  articleAuthors: emptyJoin(),
  articleCategories: emptyJoin(),
  articleTags: emptyJoin(),
  notices: { ...emptyEntity(), skipped: 0 },
  noticeTags: emptyJoin(),
  cartoons: { source: 0, inserted: 0 },
}

/** Dry run by default. Pass `--dry-run=false` to commit writes. */
function parseDryRun(argv: string[]) {
  for (const arg of argv) {
    if (arg === '--dry-run=false' || arg === '--dry-run=0') {
      return false
    }
    if (arg === '--dry-run=true' || arg === '--dry-run=1' || arg === '--dry-run') {
      return true
    }
  }
  return true
}

function resolveNewDbUrl() {
  const value = (process.env.NEW_DB_URL || process.env.NUXT_DATABASE_URL)?.trim()
  if (!value) {
    throw new Error('NUXT_DATABASE_URL is required (set in .env or pass NEW_DB_URL)')
  }
  return value
}

async function resolveOldDbUrl() {
  const fromEnv = process.env.OLD_DB_URL?.trim()
  if (fromEnv) {
    return fromEnv
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  try {
    const url = await rl.question('Old database URL (Django edupatra Postgres): ')
    const trimmed = url.trim()
    if (!trimmed) {
      throw new Error('Old database URL is required')
    }
    return trimmed
  }
  finally {
    rl.close()
  }
}

function chunk<T>(arr: T[], size: number) {
  const out: T[][] = []
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size))
  }
  return out
}

function pairKey(a: number, b: number) {
  return `${a}:${b}`
}

function logStep(label: string, detail: string) {
  console.log(`  → ${label}: ${detail}`)
}

function formatEntity(c: EntityCounts & { skipped?: number }) {
  const parts = [
    `${c.source} in source`,
    `${c.matched} matched`,
    `${c.inserted} inserted`,
  ]
  if (c.skipped !== undefined) {
    parts.splice(2, 0, `${c.skipped} skipped`)
  }
  if (c.slugFixed) {
    parts.push(`${c.slugFixed} slug-fixed`)
  }
  return parts.join(', ')
}

function formatJoin(c: JoinCounts) {
  return `${c.source} in source, ${c.inserted} inserted, ${c.skipped} already existed, ${c.missing} missing refs`
}

function printReport(dryRun: boolean) {
  const verb = dryRun ? 'would insert' : 'inserted'
  console.log(`\n=== MIGRATION REPORT${dryRun ? ' (DRY RUN)' : ''} ===`)
  console.log(`authors:             ${formatEntity(report.authors).replace('inserted', verb)}`)
  console.log(`categories:          ${formatEntity(report.categories).replace('inserted', verb)}`)
  console.log(`tags:                ${formatEntity(report.tags).replace('inserted', verb)}`)
  console.log(`articles:            ${formatEntity(report.articles).replace('inserted', verb)}`)
  console.log(`  └─ to authors:     ${formatJoin(report.articleAuthors).replace('inserted', verb)}`)
  console.log(`  └─ to categories:  ${formatJoin(report.articleCategories).replace('inserted', verb)}`)
  console.log(`  └─ to tags:        ${formatJoin(report.articleTags).replace('inserted', verb)}`)
  console.log(`notices:             ${formatEntity(report.notices).replace('inserted', verb)}`)
  console.log(`  └─ to tags:        ${formatJoin(report.noticeTags).replace('inserted', verb)}`)
  console.log(`cartoons:            ${report.cartoons.source} in source, ${report.cartoons.inserted} ${verb}`)
  console.log('\nNOTE: users_user (Django auth) was NOT migrated — see script header comment.')
  if (dryRun) {
    console.log('\nDry run complete — nothing was written. Re-run with --dry-run=false to commit.')
  }
}

async function withTransaction<T>(
  pool: Pool,
  dryRun: boolean,
  fn: (client: PoolClient) => Promise<T>,
) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    if (dryRun) {
      await client.query('ROLLBACK')
      console.log('\nRolled back transaction (dry run).')
    }
    else {
      await client.query('COMMIT')
      console.log('\nCommitted transaction.')
    }
    return result
  }
  catch (error) {
    await client.query('ROLLBACK')
    throw error
  }
  finally {
    client.release()
  }
}

async function loadSlugIdMap(client: PoolClient, table: string) {
  const { rows } = await client.query<{ id: number, slug: string }>(
    `SELECT id, slug FROM ${table}`,
  )
  const bySlug = new Map<string, number>()
  const slugs = new Set<string>()
  for (const row of rows) {
    bySlug.set(row.slug, row.id)
    slugs.add(row.slug)
  }
  return { bySlug, slugs }
}

function reserveSlug(slugs: Set<string>, baseSlug: string, fallbackId: number) {
  if (!slugs.has(baseSlug)) {
    slugs.add(baseSlug)
    return { slug: baseSlug, changed: false }
  }
  const slug = `${baseSlug}-legacy-${fallbackId}`
  slugs.add(slug)
  return { slug, changed: true }
}

function buildBulkInsert(table: string, columns: string[], rows: unknown[][]) {
  if (rows.length === 0) {
    return null
  }

  const values: unknown[] = []
  const tuples = rows.map((row, rowIndex) => {
    const placeholders = row.map((_, colIndex) => `$${rowIndex * row.length + colIndex + 1}`)
    values.push(...row)
    return `(${placeholders.join(',')})`
  })

  return {
    sql: `INSERT INTO ${table} (${columns.join(',')}) VALUES ${tuples.join(',')}`,
    values,
  }
}

async function loadPairSet(client: PoolClient, table: string, colA: string, colB: string) {
  const { rows } = await client.query<Record<string, number>>(
    `SELECT ${colA}, ${colB} FROM ${table}`,
  )
  const pairs = new Set<string>()
  for (const row of rows) {
    pairs.add(pairKey(row[colA], row[colB]))
  }
  return pairs
}

async function bulkInsertPairs(
  client: PoolClient,
  table: string,
  colA: string,
  colB: string,
  pairs: Array<[number, number]>,
  existing: Set<string>,
  counts: JoinCounts,
) {
  counts.source = pairs.length
  const pending: unknown[][] = []
  for (const [a, b] of pairs) {
    const key = pairKey(a, b)
    if (existing.has(key)) {
      counts.skipped++
      continue
    }
    existing.add(key)
    pending.push([a, b])
  }

  for (const batch of chunk(pending, BATCH)) {
    const insert = buildBulkInsert(table, [colA, colB], batch)
    if (!insert) {
      continue
    }
    await client.query(insert.sql, insert.values)
    counts.inserted += batch.length
  }
}

async function bulkInsertBySlug(
  tx: PoolClient,
  table: string,
  columns: string[],
  rows: unknown[][],
  meta: Array<{ oldId: number, slug: string }>,
  idMap: Map<number, number>,
  bySlug: Map<string, number>,
  onInserted: () => void,
) {
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    const metaBatch = meta.slice(i, i + BATCH)
    const insert = buildBulkInsert(table, columns, batch)
    if (!insert) {
      continue
    }

    const { rows: inserted } = await tx.query<{ id: number, slug: string }>(
      `${insert.sql} RETURNING id, slug`,
      insert.values,
    )
    const insertedBySlug = new Map(inserted.map(row => [row.slug, row.id]))
    for (const item of metaBatch) {
      const newId = insertedBySlug.get(item.slug)
      if (newId === undefined) {
        throw new Error(`Failed to map inserted ${table} slug: ${item.slug}`)
      }
      idMap.set(item.oldId, newId)
      bySlug.set(item.slug, newId)
      onInserted()
    }
  }
}

async function migrateAuthors(oldDb: Pool, tx: PoolClient) {
  const { rows: oldAuthors } = await oldDb.query<OldAuthor>(
    `SELECT * FROM news_author ORDER BY id`,
  )
  report.authors.source = oldAuthors.length
  const { bySlug, slugs } = await loadSlugIdMap(tx, 'authors')
  const idMap = new Map<number, number>()
  const pending: unknown[][] = []
  const pendingMeta: Array<{ oldId: number, slug: string }> = []

  for (const author of oldAuthors) {
    const slug = author.slug || `author-${author.id}`
    const existingId = bySlug.get(slug)
    if (existingId !== undefined) {
      idMap.set(author.id, existingId)
      report.authors.matched++
      continue
    }

    const { slug: finalSlug, changed } = reserveSlug(slugs, slug, author.id)
    if (changed) {
      report.authors.slugFixed++
    }
    pending.push([
      author.name,
      finalSlug,
      author.description,
      author.photo,
      author.english_name,
      author.subtitle,
      author.hide_author_name,
    ])
    pendingMeta.push({ oldId: author.id, slug: finalSlug })
  }

  await bulkInsertBySlug(
    tx,
    'authors',
    ['name', 'slug', 'description', 'image', 'english_name', 'subtitle', 'hide_author_name'],
    pending,
    pendingMeta,
    idMap,
    bySlug,
    () => { report.authors.inserted++ },
  )

  logStep('authors', formatEntity(report.authors))
  return idMap
}

async function migrateCategories(oldDb: Pool, tx: PoolClient) {
  const { rows: oldCats } = await oldDb.query<OldCategory>(
    `SELECT * FROM news_category ORDER BY level ASC, id ASC`,
  )
  report.categories.source = oldCats.length
  const { bySlug, slugs } = await loadSlugIdMap(tx, 'categories')
  const idMap = new Map<number, number>()

  const levels = [...new Set(oldCats.map(c => c.level))].sort((a, b) => a - b)

  for (const level of levels) {
    const pending: unknown[][] = []
    const pendingMeta: Array<{ oldId: number, slug: string }> = []

    for (const category of oldCats) {
      if (category.level !== level) {
        continue
      }

      const slug = category.slug || `category-${category.id}`
      const existingId = bySlug.get(slug)
      if (existingId !== undefined) {
        idMap.set(category.id, existingId)
        report.categories.matched++
        continue
      }

      const parentNewId = category.parent_id ? (idMap.get(category.parent_id) ?? null) : null
      const { slug: finalSlug, changed } = reserveSlug(slugs, slug, category.id)
      if (changed) {
        report.categories.slugFixed++
      }

      pending.push([
        category.name,
        finalSlug,
        category.description,
        category.image,
        parentNewId,
        category.is_news_category,
        category.is_organization,
      ])
      pendingMeta.push({ oldId: category.id, slug: finalSlug })
    }

    await bulkInsertBySlug(
      tx,
      'categories',
      ['name', 'slug', 'description', 'image', 'parent_id', 'is_news_category', 'is_organization', '"order"', 'is_archived'],
      pending.map(row => [...row, 0, true]),
      pendingMeta,
      idMap,
      bySlug,
      () => { report.categories.inserted++ },
    )
  }

  logStep('categories', formatEntity(report.categories))
  return idMap
}

async function migrateTags(oldDb: Pool, tx: PoolClient) {
  const { rows: oldTags } = await oldDb.query<OldTag>(
    `SELECT * FROM news_tag ORDER BY id`,
  )
  report.tags.source = oldTags.length
  const { bySlug, slugs } = await loadSlugIdMap(tx, 'tags')
  const idMap = new Map<number, number>()
  const pending: unknown[][] = []
  const pendingMeta: Array<{ oldId: number, slug: string }> = []

  for (const tag of oldTags) {
    const slug = tag.slug || `tag-${tag.id}`
    const existingId = bySlug.get(slug)
    if (existingId !== undefined) {
      idMap.set(tag.id, existingId)
      report.tags.matched++
      continue
    }

    const { slug: finalSlug, changed } = reserveSlug(slugs, slug, tag.id)
    if (changed) {
      report.tags.slugFixed++
    }
    pending.push([
      tag.name,
      finalSlug,
      tag.description,
      tag.image,
      tag.english_name,
      tag.is_organization,
      tag.is_notice_type,
    ])
    pendingMeta.push({ oldId: tag.id, slug: finalSlug })
  }

  await bulkInsertBySlug(
    tx,
    'tags',
    ['name', 'slug', 'description', 'image', 'english_name', 'is_organization', 'is_notice_type'],
    pending,
    pendingMeta,
    idMap,
    bySlug,
    () => { report.tags.inserted++ },
  )

  logStep('tags', formatEntity(report.tags))
  return idMap
}

async function migrateArticles(
  oldDb: Pool,
  tx: PoolClient,
  authorIdMap: Map<number, number>,
  categoryIdMap: Map<number, number>,
  tagIdMap: Map<number, number>,
) {
  const { rows: oldArticles } = await oldDb.query<OldArticle>(
    `SELECT * FROM news_news ORDER BY id`,
  )
  report.articles.source = oldArticles.length
  const { rows: existingLegacy } = await tx.query<{ id: number, legacy_id: number }>(
    `SELECT id, legacy_id FROM articles WHERE legacy_id IS NOT NULL`,
  )
  const legacyIdMap = new Map(existingLegacy.map(row => [row.legacy_id, row.id]))
  const { slugs } = await loadSlugIdMap(tx, 'articles')
  const articleIdMap = new Map<number, number>()

  type PendingArticle = {
    oldId: number
    slug: string
    row: unknown[]
    authorId: number | null
  }

  const pending: PendingArticle[] = []

  for (const article of oldArticles) {
    const existingId = legacyIdMap.get(article.id)
    if (existingId !== undefined) {
      articleIdMap.set(article.id, existingId)
      report.articles.skipped++
      continue
    }

    const { slug: finalSlug, changed } = reserveSlug(slugs, article.slug, article.id)
    if (changed) {
      report.articles.slugFixed++
    }

    const authorId = article.author_id ? (authorIdMap.get(article.author_id) ?? null) : null
    const publishedAt = article.published ? article.created_at : null

    pending.push({
      oldId: article.id,
      slug: finalSlug,
      authorId,
      row: [
        article.title,
        finalSlug,
        article.content,
        article.published,
        article.excerpt,
        article.excerpt,
        article.header_image,
        publishedAt,
        article.created_at,
        article.updated_at,
        article.pinned,
        article.hide_author_name,
        authorId,
        article.bs_date,
        article.thumbnail,
        article.id,
      ],
    })
  }

  const authorLinks: Array<[number, number]> = []

  for (const batch of chunk(pending, BATCH)) {
    const insert = buildBulkInsert(
      'articles',
      [
        'title', 'slug', 'content', 'published', 'generate_excerpt', 'manual_excerpt', 'excerpt',
        'header_image', 'published_at', 'created_at', 'updated_at', 'pinned', 'hide_author_name',
        'author_id', 'bs_date', 'thumbnail', 'legacy_id',
      ],
      batch.map(item => [
        item.row[0],
        item.row[1],
        item.row[2],
        item.row[3],
        false,
        item.row[4],
        item.row[5],
        item.row[6],
        item.row[7],
        item.row[8],
        item.row[9],
        item.row[10],
        item.row[11],
        item.row[12],
        item.row[13],
        item.row[14],
        item.row[15],
      ]),
    )
    if (!insert) {
      continue
    }

    const { rows: inserted } = await tx.query<{ id: number, legacy_id: number }>(
      `${insert.sql} RETURNING id, legacy_id`,
      insert.values,
    )
    const insertedByLegacyId = new Map(inserted.map(row => [row.legacy_id, row.id]))

    for (const item of batch) {
      const newId = insertedByLegacyId.get(item.oldId)
      if (newId === undefined) {
        throw new Error(`Failed to map inserted article legacy_id: ${item.oldId}`)
      }
      articleIdMap.set(item.oldId, newId)
      legacyIdMap.set(item.oldId, newId)
      report.articles.inserted++
      if (item.authorId) {
        authorLinks.push([newId, item.authorId])
      }
    }

    console.log(
      `    articles batch: ${report.articles.inserted} inserted, ${report.articles.skipped} skipped so far`,
    )
  }

  await bulkInsertPairs(
    tx,
    'articles_to_authors',
    'article_id',
    'author_id',
    authorLinks,
    new Set(),
    report.articleAuthors,
  )

  const { rows: oldArticleCats } = await oldDb.query<JoinRow>(
    `SELECT news_id, category_id FROM news_news_categories`,
  )
  const articleCategoryLinks: Array<[number, number]> = []
  for (const row of oldArticleCats) {
    const articleId = articleIdMap.get(row.news_id!)
    const categoryId = categoryIdMap.get(row.category_id!)
    if (!articleId || !categoryId) {
      report.articleCategories.missing++
      continue
    }
    articleCategoryLinks.push([articleId, categoryId])
  }
  const existingArticleCategories = await loadPairSet(tx, 'articles_to_categories', 'article_id', 'category_id')
  await bulkInsertPairs(
    tx,
    'articles_to_categories',
    'article_id',
    'category_id',
    articleCategoryLinks,
    existingArticleCategories,
    report.articleCategories,
  )
  // missing was counted separately before source was set by bulkInsertPairs
  report.articleCategories.source = oldArticleCats.length

  const { rows: oldArticleTags } = await oldDb.query<JoinRow>(
    `SELECT news_id, tag_id FROM news_news_tags`,
  )
  const articleTagLinks: Array<[number, number]> = []
  for (const row of oldArticleTags) {
    const articleId = articleIdMap.get(row.news_id!)
    const tagId = tagIdMap.get(row.tag_id!)
    if (!articleId || !tagId) {
      report.articleTags.missing++
      continue
    }
    articleTagLinks.push([articleId, tagId])
  }
  const existingArticleTags = await loadPairSet(tx, 'articles_to_tags', 'article_id', 'tag_id')
  await bulkInsertPairs(
    tx,
    'articles_to_tags',
    'article_id',
    'tag_id',
    articleTagLinks,
    existingArticleTags,
    report.articleTags,
  )
  report.articleTags.source = oldArticleTags.length

  logStep('articles', formatEntity(report.articles))
  logStep('article→authors', formatJoin(report.articleAuthors))
  logStep('article→categories', formatJoin(report.articleCategories))
  logStep('article→tags', formatJoin(report.articleTags))
  return articleIdMap
}

async function migrateNotices(
  oldDb: Pool,
  tx: PoolClient,
  categoryIdMap: Map<number, number>,
  tagIdMap: Map<number, number>,
) {
  const { rows: oldNotices } = await oldDb.query<OldNotice>(
    `SELECT * FROM notice_notice ORDER BY id`,
  )
  report.notices.source = oldNotices.length
  const { bySlug, slugs } = await loadSlugIdMap(tx, 'notices')
  const noticeIdMap = new Map<number, number>()
  const pending: unknown[][] = []
  const pendingMeta: Array<{ oldId: number, slug: string }> = []

  for (const notice of oldNotices) {
    const existingId = bySlug.get(notice.slug)
    if (existingId !== undefined) {
      noticeIdMap.set(notice.id, existingId)
      report.notices.skipped++
      continue
    }

    const { slug: finalSlug, changed } = reserveSlug(slugs, notice.slug, notice.id)
    if (changed) {
      report.notices.slugFixed++
    }

    const organizationId = notice.organization_id
      ? (categoryIdMap.get(notice.organization_id) ?? null)
      : null

    pending.push([
      notice.title,
      finalSlug,
      notice.content,
      organizationId,
      notice.published,
      notice.bs_date,
      notice.thumbnail,
      notice.created_at,
      notice.updated_at,
    ])
    pendingMeta.push({ oldId: notice.id, slug: finalSlug })
  }

  await bulkInsertBySlug(
    tx,
    'notices',
    ['title', 'slug', 'content', 'organization_id', 'published', 'bs_date', 'thumbnail', 'created_at', 'updated_at'],
    pending,
    pendingMeta,
    noticeIdMap,
    bySlug,
    () => { report.notices.inserted++ },
  )

  const { rows: oldNoticeTags } = await oldDb.query<JoinRow>(
    `SELECT notice_id, tag_id FROM notice_notice_tags`,
  )
  const noticeTagLinks: Array<[number, number]> = []
  for (const row of oldNoticeTags) {
    const noticeId = noticeIdMap.get(row.notice_id!)
    const tagId = tagIdMap.get(row.tag_id!)
    if (!noticeId || !tagId) {
      report.noticeTags.missing++
      continue
    }
    noticeTagLinks.push([noticeId, tagId])
  }
  const existingNoticeTags = await loadPairSet(tx, 'notices_to_tags', 'notice_id', 'tag_id')
  await bulkInsertPairs(
    tx,
    'notices_to_tags',
    'notice_id',
    'tag_id',
    noticeTagLinks,
    existingNoticeTags,
    report.noticeTags,
  )
  report.noticeTags.source = oldNoticeTags.length

  logStep('notices', formatEntity(report.notices))
  logStep('notice→tags', formatJoin(report.noticeTags))
}

async function migrateCartoons(oldDb: Pool, tx: PoolClient) {
  const { rows } = await oldDb.query<OldCartoon>(
    `SELECT * FROM news_cartoon ORDER BY id`,
  )
  report.cartoons.source = rows.length
  const pending: unknown[][] = rows.map(cartoon => [
    cartoon.title,
    cartoon.slug,
    cartoon.image,
    cartoon.date,
  ])

  for (const batch of chunk(pending, BATCH)) {
    const insert = buildBulkInsert(
      'cartoons',
      ['title', 'slug', 'image', 'date'],
      batch,
    )
    if (!insert) {
      continue
    }
    await tx.query(insert.sql, insert.values)
    report.cartoons.inserted += batch.length
  }

  logStep('cartoons', `${report.cartoons.source} in source, ${report.cartoons.inserted} inserted`)
}

async function main() {
  const dryRun = parseDryRun(process.argv.slice(2))
  const oldDbUrl = await resolveOldDbUrl()
  const newDbUrl = resolveNewDbUrl()

  console.log(dryRun
    ? 'Mode: DRY RUN (default) — will roll back all writes. Pass --dry-run=false to commit.'
    : 'Mode: LIVE — writes will be committed.')

  const oldPool = new Pool({ connectionString: oldDbUrl })
  const newPool = new Pool({ connectionString: newDbUrl })

  try {
    await withTransaction(newPool, dryRun, async (tx) => {
      console.log('\nMigrating authors...')
      const authorIdMap = await migrateAuthors(oldPool, tx)

      console.log('\nMigrating categories...')
      const categoryIdMap = await migrateCategories(oldPool, tx)

      console.log('\nMigrating tags...')
      const tagIdMap = await migrateTags(oldPool, tx)

      console.log('\nMigrating articles...')
      await migrateArticles(oldPool, tx, authorIdMap, categoryIdMap, tagIdMap)

      console.log('\nMigrating notices...')
      await migrateNotices(oldPool, tx, categoryIdMap, tagIdMap)
    })

    printReport(dryRun)
  }
  finally {
    await oldPool.end()
    await newPool.end()
  }
}

main().catch((error) => {
  console.error('Migration failed:', error)
  process.exit(1)
})
