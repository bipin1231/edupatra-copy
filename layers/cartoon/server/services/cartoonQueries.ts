import { cartoons } from '~~/server/db/schema'
import { desc, eq } from 'drizzle-orm'
import type { DbType } from '#layers/base/server/utils/db'
import { buildImageUrl } from '#layers/base/server/utils/imageUrl'
import { resolveCartoonUrl } from '#layers/base/server/utils/excerpt'

export async function getCartoonsQuery(db: DbType) {
  return db.select().from(cartoons).orderBy(desc(cartoons.date))
}

export async function getCartoonBySlug(db: DbType, slug: string) {
  const [cartoon] = await db.select().from(cartoons).where(eq(cartoons.slug, slug)).limit(1)
  return cartoon ?? null
}

export async function getLatestCartoon(db: DbType) {
  const [cartoon] = await db.select().from(cartoons).orderBy(desc(cartoons.date)).limit(1)
  if (!cartoon?.image) {
    return null
  }
  return buildImageUrl(cartoon.image, 'full')
}

export async function getLatestCartoonData(db: DbType) {
  const [cartoon] = await db.select().from(cartoons).orderBy(desc(cartoons.date)).limit(1)
  if (!cartoon) {
    return null
  }
  return {
    title: cartoon.title,
    slug: cartoon.slug,
    thumb: buildImageUrl(cartoon.image, 'thumb'),
  }
}

export function toCartoonListItem(cartoon: typeof cartoons.$inferSelect) {
  return {
    title: cartoon.title,
    slug: cartoon.slug,
    thumb: buildImageUrl(cartoon.image, 'thumb'),
  }
}

export function toCartoonDetail(cartoon: typeof cartoons.$inferSelect) {
  return {
    title: cartoon.title,
    slug: cartoon.slug,
    full: buildImageUrl(cartoon.image, 'full'),
    thumb: buildImageUrl(cartoon.image, 'thumb'),
    pk: cartoon.id,
    url: resolveCartoonUrl(cartoon.slug),
  }
}
