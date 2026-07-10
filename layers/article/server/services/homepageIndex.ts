import type { DbType } from '#layers/base/server/utils/db'
import { siteSettings, siteSettingsToTrendingTags, tags } from '~~/server/db/schema'
import { eq } from 'drizzle-orm'
import {
  getArticlesByCategorySlug,
  getArticlesByTagId,
  getLatestArticles,
  getPinnedArticles,
} from '#layers/article/server/services/articleQueries'
import {
  toArticleAgo,
  toArticleEdusanjal,
  toArticleExcerptAgo,
  toArticleFeature,
} from '#layers/article/server/services/articleSerializers'
import { getLatestNotices } from '#layers/notice/server/services/noticeQueries'
import { toNoticeHome } from '#layers/notice/server/services/noticeSerializers'
import { getLatestCartoon, getLatestCartoonData } from '#layers/cartoon/server/services/cartoonQueries'

async function getCurrentColumnTag(db: DbType) {
  const [settings] = await db.select().from(siteSettings).limit(1)
  if (!settings?.currentColumnTagId) {
    const [fallbackTag] = await db.select().from(tags).limit(1)
    return fallbackTag ?? null
  }
  const [currentTag] = await db.select().from(tags).where(eq(tags.id, settings.currentColumnTagId)).limit(1)
  return currentTag ?? null
}

export async function buildWebIndexData(db: DbType) {
  const pinned = await getPinnedArticles(db)
  const pinnedSlugs = new Set(pinned.map(article => article.slug))

  const allPublished = await getLatestArticles(db, 100)
  const unpinned = allPublished.filter(article => !pinnedSlugs.has(article.slug))

  const latest = unpinned.filter(article => article.thumbnail || article.featureImage).slice(0, 5)
  const imageless = unpinned.filter(article => !article.thumbnail && !article.featureImage).slice(0, 6)
  const features = await getArticlesByCategorySlug(db, 'feature', 2)
  const opinions = await getArticlesByCategorySlug(db, 'opinion', 4)
  const interviews = await getArticlesByCategorySlug(db, 'interview', 2)

  const currentColumnTag = await getCurrentColumnTag(db)
  const currentColumn = currentColumnTag
    ? await getArticlesByTagId(db, currentColumnTag.id, 4)
    : []

  const notices = await getLatestNotices(db, 4)
  const cartoon = await getLatestCartoonData(db)

  return {
    pinned: pinned.map(toArticleExcerptAgo),
    latest: latest.map(toArticleAgo),
    imageless: imageless.map(toArticleAgo),
    features: features.map(toArticleFeature),
    opinions: opinions.map(toArticleAgo),
    current_column: currentColumn.map(toArticleExcerptAgo),
    interviews: interviews.map(toArticleExcerptAgo),
    notices: notices.map(toNoticeHome),
    cartoon,
    current_column_data: currentColumnTag
      ? { name: currentColumnTag.name, slug: currentColumnTag.slug }
      : { name: '', slug: '' },
  }
}

export async function buildMobileIndexData(db: DbType) {
  const webData = await buildWebIndexData(db)
  const pinnedData = [...webData.pinned]
  if (pinnedData[0]) {
    pinnedData[0] = { ...pinnedData[0], expanded: true }
  }
  const featureData = [...webData.features]
  if (featureData[0]) {
    featureData[0] = { ...featureData[0], expanded: true }
  }
  const cartoonUrl = await getLatestCartoon(db)

  return {
    pinned: pinnedData,
    latest: webData.latest,
    features: featureData,
    opinions: webData.opinions,
    current_column: webData.current_column,
    interviews: webData.interviews,
    notices: webData.notices,
    current_column_name: webData.current_column_data.name,
    current_column_slug: webData.current_column_data.slug,
    cartoon_url: cartoonUrl,
  }
}

export async function buildEdusanjalIndexData(db: DbType) {
  const latest = await getLatestArticles(db, 3)
  return latest.map(toArticleEdusanjal)
}

export async function getTrendingTags(db: DbType) {
  const [settings] = await db.select().from(siteSettings).limit(1)
  if (!settings) {
    return []
  }
  return db.select({ name: tags.name, slug: tags.slug })
    .from(tags)
    .innerJoin(siteSettingsToTrendingTags, eq(tags.id, siteSettingsToTrendingTags.tagId))
    .where(eq(siteSettingsToTrendingTags.siteSettingsId, settings.id))
}
