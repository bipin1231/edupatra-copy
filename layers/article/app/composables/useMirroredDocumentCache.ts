import { getSessionCookie } from 'better-auth/cookies'
import { BROWSER_CACHE_CONTROL } from '#layers/base/shared/cachePolicy'

/**
 * Cache an SSR-rendered document like the API it renders from.
 *
 * Edge TTL lives on `Cloudflare-CDN-Cache-Control` (not sent to browsers). The browser
 * gets `Cache-Control: no-store` from `setCachedResponseHeaders`. Mirroring both plus
 * `Cache-Tag` keeps tag purge invalidating the page and its API together.
 *
 * Skip when a session cookie is present so SSR auth state never enters Workers Cache.
 *
 * Usage:
 *   const mirrorDocumentCache = useMirroredDocumentCache()
 *   await useFetch('/api/…', { onResponse: ({ response }) => mirrorDocumentCache(response) })
 */
export function useMirroredDocumentCache() {
  const cdnCacheControl = useResponseHeader('Cloudflare-CDN-Cache-Control')
  const cacheControl = useResponseHeader('Cache-Control')
  const cacheTag = useResponseHeader('Cache-Tag')
  // Read during setup: onResponse runs after an await, outside the Nuxt context.
  const event = useRequestEvent()

  return (response: Response) => {
    if (!import.meta.server || !response.ok) {
      return
    }
    if (event && getSessionCookie(event.headers) !== null) {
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
