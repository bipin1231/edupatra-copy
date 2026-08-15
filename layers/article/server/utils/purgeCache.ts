import type { H3Event } from 'h3'
import { eq } from 'drizzle-orm'
import type { DbType } from '#layers/base/server/utils/db'
import { articlesToAuthors, articlesToCategories, articlesToTags, notices, noticesToTags } from '~~/server/db/schema'
import { ARCHIVE_OVERVIEW_TAG, ARTICLE_LIST_TAG, NOTICE_LIST_TAG, buildArticleCacheTags, buildEntityCacheTags, buildNoticeCacheTags } from './cacheTags'
import { purgeWorkersCache } from './workersCache'

export async function purgeCacheTags(tags: string[], event?: H3Event) {
  const uniqueTags = [...new Set(tags.filter(Boolean))]
  if (!uniqueTags.length) {
    return
  }

  await purgeWorkersCache({ tags: uniqueTags }, event)
}

async function getArticleRelationIds(db: DbType, articleId: number) {
  const [tagRows, authorRows, categoryRows] = await Promise.all([
    db.select({ id: articlesToTags.tagId })
      .from(articlesToTags)
      .where(eq(articlesToTags.articleId, articleId)),
    db.select({ id: articlesToAuthors.authorId })
      .from(articlesToAuthors)
      .where(eq(articlesToAuthors.articleId, articleId)),
    db.select({ id: articlesToCategories.categoryId })
      .from(articlesToCategories)
      .where(eq(articlesToCategories.articleId, articleId)),
  ])

  return {
    tagIds: tagRows.map(row => row.id),
    authorIds: authorRows.map(row => row.id),
    categoryIds: categoryRows.map(row => row.id),
  }
}

export async function purgeArticleCache(db: DbType, articleId: number, event?: H3Event) {
  const { tagIds, authorIds, categoryIds } = await getArticleRelationIds(db, articleId)
  await purgeCacheTags([
    ...buildArticleCacheTags(articleId, tagIds, authorIds, categoryIds),
    ARTICLE_LIST_TAG,
    ARCHIVE_OVERVIEW_TAG,
  ], event)
}

export async function purgeNoticeCache(db: DbType, noticeId: number, event?: H3Event) {
  const [tagRows, noticeRows] = await Promise.all([
    db.select({ id: noticesToTags.tagId })
      .from(noticesToTags)
      .where(eq(noticesToTags.noticeId, noticeId)),
    db.select({ organizationId: notices.organizationId })
      .from(notices)
      .where(eq(notices.id, noticeId))
      .limit(1),
  ])

  await purgeCacheTags([
    ...buildNoticeCacheTags(noticeId, tagRows.map(row => row.id), noticeRows[0]?.organizationId),
    NOTICE_LIST_TAG,
  ], event)
}

export async function purgeEntityCache(entity: 'author' | 'category' | 'tag', id: number, event?: H3Event) {
  await purgeCacheTags(buildEntityCacheTags(entity, id), event)
}
