type MostReadItem = {
  slug: string
  title: string
  publishedAt: string | Date | null
}

type MostReadStatus = 'idle' | 'pending' | 'success' | 'error'

export function useMostRead() {
  const items = useState<MostReadItem[]>('most-read-items-v2', () => [])
  const status = useState<MostReadStatus>('most-read-status-v2', () => 'idle')
  const errorMessage = useState<string | null>('most-read-error-v2', () => null)
  const pendingPromise = useState<Promise<void> | null>('most-read-promise-v2', () => null)

  async function ensureLoaded() {
    if (status.value === 'success')
      return
    if (pendingPromise.value) {
      await pendingPromise.value
      return
    }

    status.value = 'pending'
    errorMessage.value = null

    const request = $fetch<MostReadItem[]>('/api/article/most-read', {
      query: { size: 8 },
    })
      .then((res) => {
        items.value = Array.isArray(res) ? res : []
        status.value = 'success'
      })
      .catch((error: unknown) => {
        status.value = 'error'
        const e = error as { data?: { statusMessage?: string }, statusMessage?: string }
        errorMessage.value = e.data?.statusMessage || e.statusMessage || 'Could not load most read.'
      })
      .finally(() => {
        pendingPromise.value = null
      })

    pendingPromise.value = request
    await request
  }

  return {
    items,
    status,
    errorMessage,
    ensureLoaded,
  }
}
