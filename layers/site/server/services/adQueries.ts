import { ads } from '~~/server/db/schema'
import { and, eq, gte, lte } from 'drizzle-orm'
import type { DbType } from '#layers/base/server/utils/db'
import { buildImageUrl } from '#layers/base/server/utils/imageUrl'

export async function getActiveAdsBySlot(db: DbType) {
  const today = new Date()
  const activeAds = await db.select().from(ads).where(and(
    eq(ads.enabled, true),
    lte(ads.start, today),
    gte(ads.end, today),
  ))

  const grouped: Record<string, { file: string | null, title: string | null, url: string | null }[]> = {}
  for (const ad of activeAds) {
    const slot = ad.slot.toLowerCase()
    if (!grouped[slot]) {
      grouped[slot] = []
    }
    grouped[slot].push({
      file: buildImageUrl(ad.file),
      title: ad.title,
      url: ad.url,
    })
  }
  return grouped
}
