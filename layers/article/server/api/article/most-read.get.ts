import { fetchMostRead } from '../../utils/mostRead'

export default defineEventHandler(async () => {
  return await fetchMostRead()
})
