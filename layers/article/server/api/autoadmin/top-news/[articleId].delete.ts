import { eq } from 'drizzle-orm'
import { homepageTopNews } from '~~/server/db/schema'
import { compactTopNewsOrder, listTopNews } from '../../../utils/topNewsAdmin'

export default defineEventHandler(async (event) => {
  const raw = getRouterParam(event, 'articleId')
  const articleId = Number(raw)
  if (!Number.isFinite(articleId))
    throw createError({ statusCode: 400, statusMessage: 'Invalid article id' })

  const db = useDb()
  const [deleted] = await db
    .delete(homepageTopNews)
    .where(eq(homepageTopNews.articleId, articleId))
    .returning({ articleId: homepageTopNews.articleId })

  if (!deleted)
    throw createError({ statusCode: 404, statusMessage: 'Top News article not found' })

  await compactTopNewsOrder(db)

  return { items: await listTopNews(db) }
})
