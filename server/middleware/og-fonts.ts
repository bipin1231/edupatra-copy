import { EMBEDDED_FONTS, NOTO_SANS_DEVANAGARI_BASE64, NOTO_SANS_LATIN_BASE64 } from '../utils/embeddedFonts'

export default defineEventHandler(async (event) => {
  if (!event.path.startsWith('/_nuxt/fonts/')) {
    return
  }

  // 1. If running on Cloudflare Workers, try fetching from native ASSETS binding first
  const cf = (event.context.cloudflare?.env || event.context) as { ASSETS?: { fetch: (url: string) => Promise<Response> } }
  const assets = cf?.ASSETS
  if (assets && typeof assets.fetch === 'function') {
    try {
      const origin = getRequestURL(event).origin
      const url = new URL(event.path, origin).href
      const res = await assets.fetch(url)
      if (res && res.ok) {
        setHeader(event, 'Content-Type', res.headers.get('content-type') || 'font/woff2')
        setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
        return Buffer.from(await res.arrayBuffer())
      }
    } catch {
      // Fall through to embedded fonts
    }
  }

  // 2. Fall back to embedded fonts (handles internal fetchWithEvent on Cloudflare Workers)
  const filename = event.path.split('/').pop()?.split('?')[0] || ''

  if (EMBEDDED_FONTS[filename]) {
    setHeader(event, 'Content-Type', 'font/woff2')
    setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
    return Buffer.from(EMBEDDED_FONTS[filename], 'base64')
  }

  if (filename.includes('pYN') || filename.toLowerCase().includes('devanagari')) {
    setHeader(event, 'Content-Type', 'font/woff2')
    setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
    return Buffer.from(NOTO_SANS_DEVANAGARI_BASE64, 'base64')
  }

  if (filename.includes('bct') || filename.toLowerCase().includes('latin')) {
    setHeader(event, 'Content-Type', 'font/woff2')
    setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
    return Buffer.from(NOTO_SANS_LATIN_BASE64, 'base64')
  }
})

