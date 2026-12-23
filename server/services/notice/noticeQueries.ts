import { notices, noticesToTags, tags, categories } from '~~/server/db/schema'
import { and, desc, eq } from 'drizzle-orm'
import type { DbType } from '#layers/base/server/utils/db'

export function noticeListSelect() {
  return {
    title: notices.title,
    slug: notices.slug,
    content: notices.content,
    bsDate: notices.bsDate,
    thumbnail: notices.thumbnail,
    createdAt: notices.createdAt,
    organizationId: notices.organizationId,
    organizationName: categories.name,
    organizationSlug: categories.slug,
  }
}

export function getPublishedNoticesQuery(db: DbType) {
  return db.select(noticeListSelect())
    .from(notices)
    .leftJoin(categories, eq(notices.organizationId, categories.id))
    .where(eq(notices.published, true))
    .orderBy(desc(notices.createdAt))
}

export async function getLatestNotices(db: DbType, limit: number) {
  return db.select(noticeListSelect())
    .from(notices)
    .leftJoin(categories, eq(notices.organizationId, categories.id))
    .where(eq(notices.published, true))
    .orderBy(desc(notices.createdAt))
    .limit(limit)
}

export async function getNoticeBySlug(db: DbType, slug: string) {
  const [notice] = await db.select({
    id: notices.id,
    title: notices.title,
    slug: notices.slug,
    content: notices.content,
    published: notices.published,
    bsDate: notices.bsDate,
    thumbnail: notices.thumbnail,
    createdAt: notices.createdAt,
  }).from(notices).where(eq(notices.slug, slug)).limit(1)
  if (!notice || !notice.published) {
    return null
  }
  return notice
}

export async function getNoticeRelations(db: DbType, noticeId: number) {
  const [organization, noticeTags] = await Promise.all([
    db.select({ name: categories.name, slug: categories.slug })
      .from(categories)
      .innerJoin(notices, eq(categories.id, notices.organizationId))
      .where(eq(notices.id, noticeId))
      .limit(1),
    db.select({ name: tags.name, slug: tags.slug })
      .from(tags)
      .innerJoin(noticesToTags, eq(tags.id, noticesToTags.tagId))
      .where(eq(noticesToTags.noticeId, noticeId)),
  ])

  return {
    organization: organization[0] ?? null,
    tags: noticeTags,
  }
}

export function getNoticesByOrganizationSlugQuery(db: DbType, organizationSlug: string) {
  return db.select(noticeListSelect())
    .from(notices)
    .innerJoin(categories, eq(notices.organizationId, categories.id))
    .where(and(eq(notices.published, true), eq(categories.slug, organizationSlug)))
    .orderBy(desc(notices.createdAt))
}

export function getNoticesByTagSlugQuery(db: DbType, tagSlug: string) {
  return db.select(noticeListSelect())
    .from(notices)
    .innerJoin(noticesToTags, eq(notices.id, noticesToTags.noticeId))
    .innerJoin(tags, eq(noticesToTags.tagId, tags.id))
    .where(and(eq(notices.published, true), eq(tags.slug, tagSlug)))
    .orderBy(desc(notices.createdAt))
}
