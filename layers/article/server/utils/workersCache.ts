import type { H3Event } from 'h3'

type WorkersCache = {
  purge: (options: {
    tags?: string[]
    pathPrefixes?: string[]
    purgeEverything?: boolean
  }) => Promise<{ success: boolean, errors?: unknown[] }>
}

type CloudflareRequest = {
  runtime?: {
    cloudflare?: {
      context?: {
        cache?: WorkersCache
      }
    }
  }
}

export async function getWorkersCache(event?: H3Event): Promise<WorkersCache | null> {
  const req = (event as { req?: CloudflareRequest } | undefined)?.req
  const runtimeCache = req?.runtime?.cloudflare?.context?.cache
  if (runtimeCache) {
    return runtimeCache
  }

  const contextCache = (event?.context?.cloudflare as { context?: { cache?: WorkersCache } } | undefined)
    ?.context?.cache
  if (contextCache) {
    return contextCache
  }

  try {
    // @ts-expect-error cloudflare:workers is a runtime virtual module
    const { cache } = await import('cloudflare:workers')
    return cache
  }
  catch {
    return null
  }
}

export async function purgeWorkersCache(
  options: {
    tags?: string[]
    pathPrefixes?: string[]
    purgeEverything?: boolean
  },
  event?: H3Event,
) {
  const cache = await getWorkersCache(event)
  if (!cache) {
    return { success: false, errors: [{ message: 'Workers cache API unavailable' }] }
  }

  const result = await cache.purge(options)
  if (!result.success) {
    console.error('Cache purge failed', result.errors)
  }
  return result
}
