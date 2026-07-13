import { refreshMostReadKv } from '../../utils/mostRead'

export default defineTask({
  meta: {
    name: 'most-read:refresh',
    description: 'Refresh most-read articles from Google Analytics into KV',
  },
  async run() {
    const items = await refreshMostReadKv()
    return { result: 'Success', count: items.length }
  },
})
