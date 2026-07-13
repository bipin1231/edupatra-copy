import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { homepageTopNews } from '~~/server/db/schema'
import { assertPublishedArticlesExist, compactTopNewsOrder, listTopNews, TOP_NEWS_LIMIT } from '../../../utils/topNewsAdmin'

const bodySchema = z.object({
  articleId: z.coerce.number().int().positive(),
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event).then(b => bodySchema.parse(b))
  const db = useDb()

  await assertPublishedArticlesExist(db, [body.articleId])
  await compactTopNewsOrder(db)

  const items = await listTopNews(db)
  if (items.length >= TOP_NEWS_LIMIT) {
    throw createError({
      statusCode: 400,
      statusMessage: `Top News can contain at most ${TOP_NEWS_LIMIT} articles.`,
    })
  }

  const [existing] = await db
    .select({ articleId: homepageTopNews.articleId })
    .from(homepageTopNews)
    .where(eq(homepageTopNews.articleId, body.articleId))
    .limit(1)

  if (existing) {
    throw createError({
      statusCode: 409,
      statusMessage: 'This article is already in Top News.',
    })
  }

  await db.insert(homepageTopNews).values({
    articleId: body.articleId,
    order: items.length,
  })

  return { items: await listTopNews(db) }
})
