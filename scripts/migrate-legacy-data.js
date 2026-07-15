/**
 * migrate-legacy-data.js
 *
 * Merges the old Django "edupatra" DB into the new Drizzle/better-auth schema.
 * This is a MERGE, not a restore: the new DB already has live data (articles,
 * categories, users, etc.) with its own IDs, so old and new IDs must be
 * remapped, not reused.
 *
 * SETUP
 * -----
 * 1. Restore the OLD dump into a scratch Postgres instance:
 *      docker run -d --name old-db -e POSTGRES_PASSWORD=pass -p 5433:5432 postgres:16
 *      psql -h localhost -p 5433 -U postgres -d postgres -f edupatra_pgsql_edupatra_..._20260714-103542.sql
 *
 * 2. Take a SCRATCH COPY of your real new DB and run this against that first.
 *    Do not point NEW_DB_URL at production until you've reviewed the report.
 *
 * 3. npm install pg
 *
 * 4. OLD_DB_URL=postgres://postgres:pass@localhost:5433/postgres \
 *    NEW_DB_URL=postgres://user:pass@localhost:5432/edupatra_scratch \
 *    node migrate-legacy-data.js
 *
 * IDEMPOTENCY
 * -----------
 * - articles: safe to re-run. Uses `legacy_id` to skip rows already migrated.
 * - authors/categories/tags: safe to re-run. Matched by slug before inserting.
 * - notices: NOT fully idempotent (no legacy_id column exists on `notices` in
 *   the new schema). Re-running will re-check by slug, but if you edited a
 *   migrated notice's slug in the new DB it could create a duplicate.
 *   Run this once, or add a legacy_id column to notices before re-running.
 * - ads / cartoons: plain insert, since the new tables were empty. Re-running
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

import pg from 'pg'

const { Pool } = pg

// Pass both as env vars on the command line when you run this script.
const OLD_DB_URL = process.env.OLD_DB_URL
const NEW_DB_URL = process.env.NEW_DB_URL

if (!OLD_DB_URL || !NEW_DB_URL) {
  console.error(
    'Missing OLD_DB_URL or NEW_DB_URL/DATABASE_URL. Check your .env or env vars.',
  )
  process.exit(1)
}

const oldDb = new Pool({ connectionString: OLD_DB_URL })
const newDb = new Pool({ connectionString: NEW_DB_URL })

const BATCH = 500
const report = {
  authors: { matched: 0, created: 0 },
  categories: { matched: 0, created: 0 },
  tags: { matched: 0, created: 0 },
  articles: { migrated: 0, skipped: 0, slugFixed: 0 },
  articleCategories: { inserted: 0, missing: 0 },
  articleTags: { inserted: 0, missing: 0 },
  notices: { migrated: 0, skipped: 0, slugFixed: 0 },
  noticeTags: { inserted: 0, missing: 0 },
  cartoons: 0,
  ads: 0,
}

function chunk(arr, size) {
  const out = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

async function uniqueSlug(client, table, baseSlug, fallbackId) {
  const { rows } = await client.query(
    `SELECT 1 FROM ${table} WHERE slug = $1`,
    [baseSlug],
  )
  if (rows.length === 0) return { slug: baseSlug, changed: false }
  return { slug: `${baseSlug}-legacy-${fallbackId}`, changed: true }
}

// ---------------------------------------------------------------------------
// STEP 1: authors
// ---------------------------------------------------------------------------
async function migrateAuthors() {
  const { rows: oldAuthors } = await oldDb.query(
    `SELECT * FROM news_author ORDER BY id`,
  )
  const idMap = new Map()

  for (const a of oldAuthors) {
    const slug = a.slug || `author-${a.id}`
    const { rows: existing } = await newDb.query(
      `SELECT id FROM authors WHERE slug = $1`,
      [slug],
    )

    if (existing.length) {
      idMap.set(a.id, existing[0].id)
      report.authors.matched++
      continue
    }

    const { slug: finalSlug } = await uniqueSlug(newDb, 'authors', slug, a.id)
    const { rows: inserted } = await newDb.query(
      `INSERT INTO authors (name, slug, description, image, english_name, subtitle, hide_author_name, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7, now(), now()) RETURNING id`,
      [
        a.name,
        finalSlug,
        a.description,
        a.photo,
        a.english_name,
        a.subtitle,
        a.hide_author_name,
      ],
    )
    idMap.set(a.id, inserted[0].id)
    report.authors.created++
  }
  return idMap
}

// ---------------------------------------------------------------------------
// STEP 2: categories (parents before children, using old MPTT `level`)
// ---------------------------------------------------------------------------
async function migrateCategories() {
  const { rows: oldCats } = await oldDb.query(
    `SELECT * FROM news_category ORDER BY level ASC, id ASC`,
  )
  const idMap = new Map()

  for (const c of oldCats) {
    const slug = c.slug || `category-${c.id}`
    const { rows: existing } = await newDb.query(
      `SELECT id FROM categories WHERE slug = $1`,
      [slug],
    )

    if (existing.length) {
      idMap.set(c.id, existing[0].id)
      report.categories.matched++
      continue
    }

    const parentNewId = c.parent_id ? (idMap.get(c.parent_id) ?? null) : null
    const { slug: finalSlug } = await uniqueSlug(
      newDb,
      'categories',
      slug,
      c.id,
    )
    const { rows: inserted } = await newDb.query(
      `INSERT INTO categories (name, slug, description, image, parent_id, is_news_category, is_organization, "order", is_archived, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7, 0, true, now(), now()) RETURNING id`,
      [
        c.name,
        finalSlug,
        c.description,
        c.image,
        parentNewId,
        c.is_news_category,
        c.is_organization,
      ],
    )
    idMap.set(c.id, inserted[0].id)
    report.categories.created++
  }
  return idMap
}

// ---------------------------------------------------------------------------
// STEP 3: tags
// ---------------------------------------------------------------------------
async function migrateTags() {
  const { rows: oldTags } = await oldDb.query(
    `SELECT * FROM news_tag ORDER BY id`,
  )
  const idMap = new Map()

  for (const t of oldTags) {
    const slug = t.slug || `tag-${t.id}`
    const { rows: existing } = await newDb.query(
      `SELECT id FROM tags WHERE slug = $1`,
      [slug],
    )

    if (existing.length) {
      idMap.set(t.id, existing[0].id)
      report.tags.matched++
      continue
    }

    const { slug: finalSlug } = await uniqueSlug(newDb, 'tags', slug, t.id)
    const { rows: inserted } = await newDb.query(
      `INSERT INTO tags (name, slug, description, image, english_name, is_organization, is_notice_type, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7, now(), now()) RETURNING id`,
      [
        t.name,
        finalSlug,
        t.description,
        t.image,
        t.english_name,
        t.is_organization,
        t.is_notice_type,
      ],
    )
    idMap.set(t.id, inserted[0].id)
    report.tags.created++
  }
  return idMap
}

// ---------------------------------------------------------------------------
// STEP 4: articles (+ articles_to_authors / _categories / _tags)
// ---------------------------------------------------------------------------
async function migrateArticles(authorIdMap, categoryIdMap, tagIdMap) {
  const { rows: oldArticles } = await oldDb.query(
    `SELECT * FROM news_news ORDER BY id`,
  )
  const articleIdMap = new Map()

  for (const batch of chunk(oldArticles, BATCH)) {
    for (const n of batch) {
      const { rows: already } = await newDb.query(
        `SELECT id FROM articles WHERE legacy_id = $1`,
        [n.id],
      )
      if (already.length) {
        articleIdMap.set(n.id, already[0].id)
        report.articles.skipped++
        continue
      }

      const { slug: finalSlug, changed } = await uniqueSlug(
        newDb,
        'articles',
        n.slug,
        n.id,
      )
      if (changed) report.articles.slugFixed++

      const newAuthorId = n.author_id
        ? (authorIdMap.get(n.author_id) ?? null)
        : null
      const publishedAt = n.published ? n.created_at : null

      const { rows: inserted } = await newDb.query(
        `INSERT INTO articles
          (title, slug, content, published, generate_excerpt, manual_excerpt, excerpt,
           header_image, published_at, created_at, updated_at, pinned, hide_author_name,
           author_id, bs_date, thumbnail, legacy_id)
         VALUES ($1,$2,$3,$4, false, $5,$5, $6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         RETURNING id`,
        [
          n.title,
          finalSlug,
          n.content,
          n.published,
          n.excerpt,
          n.header_image,
          publishedAt,
          n.created_at,
          n.updated_at,
          n.pinned,
          n.hide_author_name,
          newAuthorId,
          n.bs_date,
          n.thumbnail,
          n.id,
        ],
      )
      const newId = inserted[0].id
      articleIdMap.set(n.id, newId)
      report.articles.migrated++

      if (newAuthorId) {
        await newDb.query(
          `INSERT INTO articles_to_authors (article_id, author_id) VALUES ($1,$2)`,
          [newId, newAuthorId],
        )
      }
    }
    console.log(
      `articles: ${report.articles.migrated} migrated, ${report.articles.skipped} skipped so far`,
    )
  }

  // join tables
  const { rows: oldArticleCats } = await oldDb.query(
    `SELECT news_id, category_id FROM news_news_categories`,
  )
  for (const r of oldArticleCats) {
    const articleId = articleIdMap.get(r.news_id)
    const categoryId = categoryIdMap.get(r.category_id)
    if (!articleId || !categoryId) {
      report.articleCategories.missing++
      continue
    }
    const { rows: exists } = await newDb.query(
      `SELECT 1 FROM articles_to_categories WHERE article_id=$1 AND category_id=$2`,
      [articleId, categoryId],
    )
    if (exists.length) continue
    await newDb.query(
      `INSERT INTO articles_to_categories (article_id, category_id) VALUES ($1,$2)`,
      [articleId, categoryId],
    )
    report.articleCategories.inserted++
  }

  const { rows: oldArticleTags } = await oldDb.query(
    `SELECT news_id, tag_id FROM news_news_tags`,
  )
  for (const r of oldArticleTags) {
    const articleId = articleIdMap.get(r.news_id)
    const tagId = tagIdMap.get(r.tag_id)
    if (!articleId || !tagId) {
      report.articleTags.missing++
      continue
    }
    const { rows: exists } = await newDb.query(
      `SELECT 1 FROM articles_to_tags WHERE article_id=$1 AND tag_id=$2`,
      [articleId, tagId],
    )
    if (exists.length) continue
    await newDb.query(
      `INSERT INTO articles_to_tags (article_id, tag_id) VALUES ($1,$2)`,
      [articleId, tagId],
    )
    report.articleTags.inserted++
  }

  return articleIdMap
}

// ---------------------------------------------------------------------------
// STEP 5: notices (+ notices_to_tags)
// ---------------------------------------------------------------------------
async function migrateNotices(categoryIdMap, tagIdMap) {
  const { rows: oldNotices } = await oldDb.query(
    `SELECT * FROM notice_notice ORDER BY id`,
  )
  const noticeIdMap = new Map()

  for (const nt of oldNotices) {
    const { rows: bySlug } = await newDb.query(
      `SELECT id FROM notices WHERE slug = $1`,
      [nt.slug],
    )
    if (bySlug.length) {
      noticeIdMap.set(nt.id, bySlug[0].id)
      report.notices.skipped++
      continue
    }

    const { slug: finalSlug, changed } = await uniqueSlug(
      newDb,
      'notices',
      nt.slug,
      nt.id,
    )
    if (changed) report.notices.slugFixed++

    const organizationId = nt.organization_id
      ? (categoryIdMap.get(nt.organization_id) ?? null)
      : null

    const { rows: inserted } = await newDb.query(
      `INSERT INTO notices (title, slug, content, organization_id, published, bs_date, thumbnail, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [
        nt.title,
        finalSlug,
        nt.content,
        organizationId,
        nt.published,
        nt.bs_date,
        nt.thumbnail,
        nt.created_at,
        nt.updated_at,
      ],
    )
    noticeIdMap.set(nt.id, inserted[0].id)
    report.notices.migrated++
  }

  const { rows: oldNoticeTags } = await oldDb.query(
    `SELECT notice_id, tag_id FROM notice_notice_tags`,
  )
  for (const r of oldNoticeTags) {
    const noticeId = noticeIdMap.get(r.notice_id)
    const tagId = tagIdMap.get(r.tag_id)
    if (!noticeId || !tagId) {
      report.noticeTags.missing++
      continue
    }
    const { rows: exists } = await newDb.query(
      `SELECT 1 FROM notices_to_tags WHERE notice_id=$1 AND tag_id=$2`,
      [noticeId, tagId],
    )
    if (exists.length) continue
    await newDb.query(
      `INSERT INTO notices_to_tags (notice_id, tag_id) VALUES ($1,$2)`,
      [noticeId, tagId],
    )
    report.noticeTags.inserted++
  }
}

// ---------------------------------------------------------------------------
// STEP 6: cartoons, ads (new tables were empty — plain insert, run ONCE)
// ---------------------------------------------------------------------------
async function migrateCartoons() {
  const { rows } = await oldDb.query(`SELECT * FROM news_cartoon ORDER BY id`)
  for (const c of rows) {
    await newDb.query(
      `INSERT INTO cartoons (title, slug, image, date, created_at, updated_at)
       VALUES ($1,$2,$3,$4, now(), now())`,
      [c.title, c.slug, c.image, c.date],
    )
    report.cartoons++
  }
}

async function migrateAds() {
  const { rows } = await oldDb.query(`SELECT * FROM ad_ad ORDER BY id`)
  for (const a of rows) {
    await newDb.query(
      `INSERT INTO ads (start, "end", file, enabled, title, url, slot, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7, now(), now())`,
      [a.start, a.end, a.file, a.enabled, a.title, a.url, a.slot],
    )
    report.ads++
  }
}

// ---------------------------------------------------------------------------
async function main() {
  console.log('Migrating authors...')
  const authorIdMap = await migrateAuthors()

  console.log('Migrating categories...')
  const categoryIdMap = await migrateCategories()

  console.log('Migrating tags...')
  const tagIdMap = await migrateTags()

  console.log('Migrating articles...')
  await migrateArticles(authorIdMap, categoryIdMap, tagIdMap)

  console.log('Migrating notices...')
  await migrateNotices(categoryIdMap, tagIdMap)

  console.log('Migrating ads...')
  await migrateAds()

  console.log('\n=== MIGRATION REPORT ===')
  console.log(JSON.stringify(report, null, 2))
  console.log(
    '\nNOTE: users_user (Django auth) was NOT migrated — see script header comment.',
  )

  await oldDb.end()
  await newDb.end()
}

main().catch((err) => {
  console.error('Migration failed:', err)
  process.exit(1)
})
