import type { DbType } from '#layers/base/server/utils/db'
import { siteSettings, siteSettingsToTrendingTags, tags } from '~~/server/db/schema'
import { eq } from 'drizzle-orm'

export async function getTrendingTags(db: DbType) {
  const [settings] = await db.select({ id: siteSettings.id }).from(siteSettings).limit(1)
  if (!settings) {
    return []
  }
  return db.select({ name: tags.name, slug: tags.slug })
    .from(tags)
    .innerJoin(siteSettingsToTrendingTags, eq(tags.id, siteSettingsToTrendingTags.tagId))
    .where(eq(siteSettingsToTrendingTags.siteSettingsId, settings.id))
}
