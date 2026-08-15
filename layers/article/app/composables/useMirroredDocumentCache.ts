import { BROWSER_CACHE_CONTROL } from '~~/layers/base/shared/cachePolicy'

/**
 * Cache an SSR-rendered document like the API it renders from.
 *
 * Edge TTL lives on `Cloudflare-CDN-Cache-Control` (not sent to browsers). The browser
 * gets `Cache-Control: no-store` from `setCachedResponseHeaders`. Mirroring both plus
 * `Cache-Tag` keeps tag purge invalidating the page and its API together.
 *
 * Usage:
 *   const mirrorDocumentCache = useMirroredDocumentCache()
 *   await useFetch('/api/…', { onResponse: ({ response }) => mirrorDocumentCache(response) })
 */
export function useMirroredDocumentCache() {
  const cdnCacheControl = useResponseHeader('Cloudflare-CDN-Cache-Control')
  const cacheControl = useResponseHeader('Cache-Control')
  const cacheTag = useResponseHeader('Cache-Tag')

  return (response: Response) => {
    if (!import.meta.server || !response.ok) {
      return
    }
    const tag = response.headers.get('cache-tag')
    const edge = response.headers.get('cloudflare-cdn-cache-control')
    if (!tag || !edge) {
      return
    }
    cdnCacheControl.value = edge
    cacheTag.value = tag
    cacheControl.value = response.headers.get('cache-control') ?? BROWSER_CACHE_CONTROL
  }
}
