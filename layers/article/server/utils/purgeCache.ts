import type { H3Event } from 'h3'
import { eq } from 'drizzle-orm'
import type { DbType } from '#layers/base/server/utils/db'
import { articlesToAuthors, articlesToCategories, articlesToTags } from '~~/server/db/schema'
import { ARCHIVE_OVERVIEW_TAG, ARTICLE_LIST_TAG, buildArticleCacheTags, buildEntityCacheTags } from './cacheTags'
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

export async function purgeEntityCache(entity: 'author' | 'category' | 'tag', id: number, event?: H3Event) {
  await purgeCacheTags(buildEntityCacheTags(entity, id), event)
}
