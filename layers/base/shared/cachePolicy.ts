/** Edge (Cloudflare-CDN-Cache-Control); stripped before the response reaches the browser. */
export const EDGE_CACHE_CONTROL = 'max-age=31536000'

/** Shorter edge TTL for pages that intentionally rotate (e.g. archive overview). */
export const EDGE_CACHE_CONTROL_12H = 'max-age=43200'

/** Browser Cache-Control on opt-in cached public responses. */
export const BROWSER_CACHE_CONTROL = 'private, no-store, no-cache, must-revalidate'
