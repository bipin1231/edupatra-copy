import { BROWSER_CACHE_CONTROL } from '~~/layers/base/shared/cachePolicy'

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('beforeResponse', (event) => {
    if (getResponseHeader(event, 'Cache-Control')) {
      return
    }

    // Opt-in routes set Cloudflare-CDN-Cache-Control + Cache-Control in setCachedResponseHeaders().
    setResponseHeader(event, 'Cache-Control', BROWSER_CACHE_CONTROL)
    setResponseHeader(event, 'Vary', '*')
  })
})
