import { articles, articlesToTags, tags } from '~~/server/db/schema'
import { desc, eq, sql } from 'drizzle-orm'
import { buildImageUrl } from '#layers/base/server/utils/imageUrl'
import { buildEntityListCacheTags, setCachedResponseHeaders } from '#layers/article/server/utils/cacheTags'

export default defineEventHandler(async (event) => {
  const db = useDb()

  const tagsResult = await db.select({
    name: tags.name,
    slug: tags.slug,
    description: tags.description,
    image: tags.image,
    articleCount: sql<number>`COUNT(DISTINCT CASE WHEN ${articles.published} = true THEN ${articlesToTags.articleId} ELSE NULL END)`.as('articleCount'),
  })
    .from(tags)
    .leftJoin(articlesToTags, eq(tags.id, articlesToTags.tagId))
    .leftJoin(articles, eq(articlesToTags.articleId, articles.id))
    .groupBy(tags.id, tags.name, tags.slug, tags.description, tags.image)
    .orderBy(desc(sql`"articleCount"`))

  setCachedResponseHeaders(event, buildEntityListCacheTags('tag'))

  return tagsResult.map(tag => ({
    ...tag,
    image: buildImageUrl(tag.image),
  }))
})
