import { z } from 'zod'
import { assertPublishedArticlesExist, replaceTopNews, TOP_NEWS_LIMIT } from '../../../utils/topNewsAdmin'

const bodySchema = z.object({
  articleIds: z.array(z.coerce.number().int().positive()).max(TOP_NEWS_LIMIT),
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event).then(b => bodySchema.parse(b))
  const db = useDb()

  if (new Set(body.articleIds).size !== body.articleIds.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Top News article IDs must be unique.',
    })
  }

  await assertPublishedArticlesExist(db, body.articleIds)

  return { items: await replaceTopNews(db, body.articleIds) }
})
