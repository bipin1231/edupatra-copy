import { listTopNews } from '../../../utils/topNewsAdmin'

export default defineEventHandler(async () => {
  const db = useDb()
  const items = await listTopNews(db)

  return { items }
})
