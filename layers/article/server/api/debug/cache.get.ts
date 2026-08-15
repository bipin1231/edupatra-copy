type CacheProbe = {
  present: boolean
  type?: string
  keys?: string[]
  hasPurge?: boolean
  error?: string
}

function describeCache(cache: unknown): CacheProbe {
  if (cache == null) {
    return { present: false, type: cache === null ? 'null' : 'undefined' }
  }

  if (typeof cache !== 'object') {
    return { present: true, type: typeof cache }
  }

  return {
    present: true,
    type: 'object',
    keys: Object.keys(cache),
    hasPurge: typeof (cache as { purge?: unknown }).purge === 'function',
  }
}

function probe(getter: () => unknown): CacheProbe {
  try {
    return describeCache(getter())
  }
  catch (error) {
    return {
      present: false,
      error: error instanceof Error ? error.message : String(error),
    }
  }
}

export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const cloudflareContext = event.context.cloudflare as
    | { context?: { cache?: unknown } }
    | undefined

  const ctx = cloudflareContext?.context

  let workersImport: CacheProbe & { importOk?: boolean } = { present: false }
  try {
    // @ts-expect-error cloudflare:workers is a runtime virtual module
    const { cache } = await import('cloudflare:workers')
    workersImport = { importOk: true, ...describeCache(cache) }
  }
  catch (error) {
    workersImport = {
      importOk: false,
      present: false,
      error: error instanceof Error ? error.message : String(error),
    }
  }

  const req = (event as { req?: { runtime?: { cloudflare?: { context?: { cache?: unknown } } } } }).req
  const runtimeCloudflare = req?.runtime?.cloudflare

  return {
    path: event.path,
    eventContextCloudflare: {
      present: cloudflareContext != null,
      contextPresent: ctx != null,
      cache: probe(() => ctx?.cache),
    },
    eventReqRuntimeCloudflare: {
      present: runtimeCloudflare != null,
      contextPresent: runtimeCloudflare?.context != null,
      cache: probe(() => runtimeCloudflare?.context?.cache),
    },
    cloudflareWorkersImport: workersImport,
  }
})
