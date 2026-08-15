import { purgeWorkersCache } from '#layers/article/server/utils/workersCache'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const result = await purgeWorkersCache({ purgeEverything: true }, event)

  return {
    ok: result.success,
    purgeEverything: true,
    errors: result.errors,
  }
})
