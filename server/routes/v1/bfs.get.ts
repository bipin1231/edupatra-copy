import { handleV1Bfs } from '~~/server/utils/v1Handlers'

export default defineEventHandler(async () => {
  return await handleV1Bfs()
})
