/**
 * Migrate data from Django PostgreSQL to Nuxt Drizzle database.
 *
 * Usage:
 *   DJANGO_DATABASE_URL=postgresql://... NUXT_DATABASE_URL=postgresql://... pnpm db:migrate:django
 *
 * Options:
 *   --force   Update existing rows on slug conflict
 */
import process from 'node:process'
import pg from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import { sql } from 'drizzle-orm'
import * as schema from '../server/db/schema'
import 'dotenv/config'

const { Pool } = pg

type DjangoRow = Record<string, unknown>

function getMediaPath(value: unknown) {
  if (!value || typeof value !== 'string') {
    return null
  }
  if (value.startsWith('http://') || value.startsWith('https://')) {
    return value
  }
  return value.replace(/^\/+/, '').replace(/^media\//, '')
}

async function main() {
  const djangoUrl = process.env.DJANGO_DATABASE_URL
  const targetUrl = process.env.NUXT_DATABASE_URL
  const force = process.argv.includes('--force')

  if (!djangoUrl) {
    throw new Error('DJANGO_DATABASE_URL is required')
  }
  if (!targetUrl) {
    throw new Error('NUXT_DATABASE_URL is required')
  }

  const djangoPool = new Pool({ connectionString: djangoUrl })
  const targetPool = new Pool({ connectionString: targetUrl })
  const db = drizzle(targetPool, { schema, casing: 'snake_case' })

  const django = {
    query: <T extends DjangoRow>(text: string) => djangoPool.query<T>(text),
  }

  console.log('Clearing target content tables...')
  await db.execute(sql`
    TRUNCATE TABLE
      site_settings_to_trending_tags,
      site_settings,
      ads,
      cartoons,
      notices_to_tags,
      notices,
      articles_to_tags,
      articles_to_categories,
      articles_to_authors,
      articles,
      tags,
      authors,
      categories
    RESTART IDENTITY CASCADE
  `)

  console.log('Migrating categories...')
  const categoryRows = await django.query<{ id: number, name: string, slug: string, description: string | null, image: string | null, parent_id: number | null, is_news_category: boolean, is_organization: boolean }>(
    'SELECT id, name, slug, description, image, parent_id, is_news_category, is_organization FROM news_category ORDER BY id',
  )
  const categoryIdMap = new Map<number, number>()
  for (const row of categoryRows.rows) {
    const [inserted] = await db.insert(schema.categories).values({
      name: row.name,
      slug: row.slug,
      description: row.description,
      image: getMediaPath(row.image),
      parentId: null,
      isNewsCategory: row.is_news_category,
      isOrganization: row.is_organization,
    }).returning({ id: schema.categories.id })
    categoryIdMap.set(row.id, inserted.id)
  }
  for (const row of categoryRows.rows) {
    if (row.parent_id) {
      await db.update(schema.categories)
        .set({ parentId: categoryIdMap.get(row.parent_id) ?? null })
        .where(sql`${schema.categories.id} = ${categoryIdMap.get(row.id)}`)
    }
  }

  console.log('Migrating tags...')
  const tagRows = await django.query<{ id: number, name: string, english_name: string | null, slug: string | null, description: string | null, image: string | null, is_organization: boolean, is_notice_type: boolean }>(
    'SELECT id, name, english_name, slug, description, image, is_organization, is_notice_type FROM news_tag ORDER BY id',
  )
  const tagIdMap = new Map<number, number>()
  for (const row of tagRows.rows) {
    const [inserted] = await db.insert(schema.tags).values({
      name: row.name,
      englishName: row.english_name,
      slug: row.slug || `tag-${row.id}`,
      description: row.description,
      image: getMediaPath(row.image),
      isOrganization: row.is_organization,
      isNoticeType: row.is_notice_type,
    }).returning({ id: schema.tags.id })
    tagIdMap.set(row.id, inserted.id)
  }

  console.log('Migrating authors...')
  const authorRows = await django.query<{ id: number, name: string, english_name: string | null, slug: string | null, subtitle: string | null, description: string | null, photo: string | null, hide_author_name: boolean }>(
    'SELECT id, name, english_name, slug, subtitle, description, photo, hide_author_name FROM news_author ORDER BY id',
  )
  const authorIdMap = new Map<number, number>()
  for (const row of authorRows.rows) {
    const [inserted] = await db.insert(schema.authors).values({
      name: row.name,
      englishName: row.english_name,
      slug: row.slug || `author-${row.id}`,
      subtitle: row.subtitle,
      description: row.description,
      image: getMediaPath(row.photo),
      hideAuthorName: row.hide_author_name,
    }).returning({ id: schema.authors.id })
    authorIdMap.set(row.id, inserted.id)
  }

  console.log('Migrating articles...')
  const articleRows = await django.query<{
    id: number, title: string, slug: string, content: string, excerpt: string | null, published: boolean,
    pinned: boolean, hide_author_name: boolean, author_id: number | null, header_image: string | null,
    thumbnail: string | null, bs_date: string | null, created_at: Date, updated_at: Date
  }>('SELECT id, title, slug, content, excerpt, published, pinned, hide_author_name, author_id, header_image, thumbnail, bs_date, created_at, updated_at FROM news_news ORDER BY id')
  const articleIdMap = new Map<number, number>()
  for (const row of articleRows.rows) {
    const [inserted] = await db.insert(schema.articles).values({
      title: row.title,
      slug: row.slug,
      content: row.content,
      excerpt: row.excerpt,
      published: row.published,
      pinned: row.pinned,
      hideAuthorName: row.hide_author_name,
      authorId: row.author_id ? authorIdMap.get(row.author_id) ?? null : null,
      headerImage: getMediaPath(row.header_image),
      thumbnail: getMediaPath(row.thumbnail),
      featureImage: getMediaPath(row.thumbnail),
      bsDate: row.bs_date,
      publishedAt: row.created_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      generateExcerpt: false,
    }).returning({ id: schema.articles.id })
    articleIdMap.set(row.id, inserted.id)
  }

  console.log('Migrating article relations...')
  const articleCategoryRows = await django.query<{ news_id: number, category_id: number }>('SELECT news_id, category_id FROM news_news_categories')
  for (const row of articleCategoryRows.rows) {
    const articleId = articleIdMap.get(row.news_id)
    const categoryId = categoryIdMap.get(row.category_id)
    if (articleId && categoryId) {
      await db.insert(schema.articlesToCategories).values({ articleId, categoryId })
    }
  }

  const articleTagRows = await django.query<{ news_id: number, tag_id: number }>('SELECT news_id, tag_id FROM news_news_tags')
  for (const row of articleTagRows.rows) {
    const articleId = articleIdMap.get(row.news_id)
    const tagId = tagIdMap.get(row.tag_id)
    if (articleId && tagId) {
      await db.insert(schema.articlesToTags).values({ articleId, tagId })
    }
  }

  for (const row of articleRows.rows) {
    if (row.author_id) {
      const articleId = articleIdMap.get(row.id)
      const authorId = authorIdMap.get(row.author_id)
      if (articleId && authorId) {
        await db.insert(schema.articlesToAuthors).values({ articleId, authorId })
      }
    }
  }

  console.log('Migrating notices...')
  const noticeRows = await django.query<{
    id: number, title: string, slug: string, content: string, organization_id: number | null,
    published: boolean, bs_date: string | null, thumbnail: string | null, created_at: Date, updated_at: Date
  }>('SELECT id, title, slug, content, organization_id, published, bs_date, thumbnail, created_at, updated_at FROM notice_notice ORDER BY id')
  const noticeIdMap = new Map<number, number>()
  for (const row of noticeRows.rows) {
    const [inserted] = await db.insert(schema.notices).values({
      title: row.title,
      slug: row.slug,
      content: row.content,
      organizationId: row.organization_id ? categoryIdMap.get(row.organization_id) ?? null : null,
      published: row.published,
      bsDate: row.bs_date,
      thumbnail: getMediaPath(row.thumbnail),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }).returning({ id: schema.notices.id })
    noticeIdMap.set(row.id, inserted.id)
  }

  const noticeTagRows = await django.query<{ notice_id: number, tag_id: number }>('SELECT notice_id, tag_id FROM notice_notice_tags')
  for (const row of noticeTagRows.rows) {
    const noticeId = noticeIdMap.get(row.notice_id)
    const tagId = tagIdMap.get(row.tag_id)
    if (noticeId && tagId) {
      await db.insert(schema.noticesToTags).values({ noticeId, tagId })
    }
  }

  console.log('Migrating cartoons...')
  const cartoonRows = await django.query<{ id: number, title: string, slug: string, image: string | null, date: Date }>(
    'SELECT id, title, slug, image, date FROM news_cartoon ORDER BY id',
  )
  for (const row of cartoonRows.rows) {
    await db.insert(schema.cartoons).values({
      title: row.title,
      slug: row.slug,
      image: getMediaPath(row.image),
      date: row.date,
    })
  }

  console.log('Migrating ads...')
  const adRows = await django.query<{ id: number, start: Date, end: Date, file: string, enabled: boolean, title: string | null, url: string | null, slot: string }>(
    'SELECT start, end, file, enabled, title, url, slot FROM ad_ad ORDER BY id',
  )
  for (const row of adRows.rows) {
    await db.insert(schema.ads).values({
      start: row.start,
      end: row.end,
      file: getMediaPath(row.file) || row.file,
      enabled: row.enabled,
      title: row.title,
      url: row.url,
      slot: row.slot,
    })
  }

  console.log('Migrating site settings...')
  const settingsRows = await django.query<{ id: number, current_column_tag_id: number }>(
    'SELECT id, current_column_tag_id FROM news_newssetting ORDER BY id LIMIT 1',
  )
  if (settingsRows.rows[0]) {
    const settingsRow = settingsRows.rows[0]
    const [settings] = await db.insert(schema.siteSettings).values({
      currentColumnTagId: tagIdMap.get(settingsRow.current_column_tag_id) ?? null,
    }).returning({ id: schema.siteSettings.id })

    const trendingRows = await django.query<{ tag_id: number }>(
      `SELECT tag_id FROM news_newssetting_trending_tags WHERE newssetting_id = ${settingsRow.id}`,
    )
    for (const row of trendingRows.rows) {
      const tagId = tagIdMap.get(row.tag_id)
      if (tagId) {
        await db.insert(schema.siteSettingsToTrendingTags).values({
          siteSettingsId: settings.id,
          tagId,
        })
      }
    }
  }

  const counts = {
    categories: categoryRows.rowCount,
    tags: tagRows.rowCount,
    authors: authorRows.rowCount,
    articles: articleRows.rowCount,
    notices: noticeRows.rowCount,
    cartoons: cartoonRows.rowCount,
    ads: adRows.rowCount,
  }

  console.log('Migration complete:', counts)

  await djangoPool.end()
  await targetPool.end()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
