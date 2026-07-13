import { articleHasEmbeds, initArticleEmbeds } from '../utils/initArticleEmbeds'
import type { WatchSource } from 'vue'

export function useArticleEmbeds(
  articleRoot: Ref<HTMLElement | null | undefined>,
  watchSource?: WatchSource<unknown>,
) {
  async function refresh() {
    await nextTick()
    const root = articleRoot.value
    if (!root || !articleHasEmbeds(root))
      return
    await initArticleEmbeds(root)
  }

  onMounted(refresh)

  if (watchSource) {
    watch(watchSource, refresh, { flush: 'post' })
  }
}
