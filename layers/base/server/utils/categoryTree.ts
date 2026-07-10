import { categories } from '~~/server/db/schema'
import { eq, inArray } from 'drizzle-orm'
import type { DbType } from '#layers/base/server/utils/db'

export async function getCategoryDescendantIds(db: DbType, categoryId: number) {
  const allCategories = await db.select({
    id: categories.id,
    parentId: categories.parentId,
  }).from(categories)

  const descendantIds = new Set<number>([categoryId])
  let changed = true
  while (changed) {
    changed = false
    for (const category of allCategories) {
      if (category.parentId && descendantIds.has(category.parentId) && !descendantIds.has(category.id)) {
        descendantIds.add(category.id)
        changed = true
      }
    }
  }
  return Array.from(descendantIds)
}

export async function getCategoryBySlug(db: DbType, slug: string) {
  const [category] = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1)
  return category
}

export async function getCategoryIdsBySlugWithDescendants(db: DbType, slug: string) {
  const category = await getCategoryBySlug(db, slug)
  if (!category) {
    return null
  }
  const ids = await getCategoryDescendantIds(db, category.id)
  return { category, ids }
}

export async function getCategoriesByIds(db: DbType, ids: number[]) {
  if (!ids.length) {
    return []
  }
  return db.select().from(categories).where(inArray(categories.id, ids))
}
