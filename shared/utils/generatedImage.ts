/*
 * Path of a generated title card (nuxt-og-image `Article.takumi`, 1200x628 PNG), used by the
 * website, og:image and the mobile API for pages and articles without an image.
 *
 * Encoded exactly like nuxt-og-image's `encodeOgImageParams`, so a page has one card URL,
 * rendered and cached once by Cloudflare. URL signing is off (`ogImage.security.secret: false`).
 */

/**
 * Cache version of the card URLs. Cloudflare caches each card (and every resized copy) for days,
 * including any drawn while rendering was broken. Bump this to make every cache fetch a fresh card.
 * The renderer ignores the query, so only the cache key changes.
 */
const CARD_VERSION = 2

function b64Encode(value: string) {
  let binary = ''
  for (const byte of new TextEncoder().encode(value)) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '~')
}

function encodeTitle(title: string) {
  const encoded = encodeURIComponent((title.startsWith('~') ? `~${title}` : title).replace(/_/g, '__'))
    .replace(/%20/g, '+')
  // Non-ASCII, percent-encoded or filename-unsafe titles are base64'd, as the plugin does.
  // eslint-disable-next-line no-control-regex
  return /[^\u0000-\u007F]/.test(title) || encoded.includes('%') || /[<>:"/\\|?*\u0000-\u001F]/.test(title)
    ? `~${b64Encode(title)}`
    : encoded
}

/** e.g. `generatedOgImagePath(article.title, '/news/<slug>')` → `/_og/d/c_Article.takumi%2C….png?v=2` */
export function generatedOgImagePath(title: string, pagePath: string) {
  const params = ['c_Article.takumi', `title_${encodeTitle(title.trim() ? title : 'Edupatra')}`]
  if (pagePath !== '/') {
    params.push(`p_${b64Encode(JSON.stringify(pagePath))}`)
  }
  return `/_og/d/${params.join('%2C').replace(/\+/g, '%2B')}.png?v=${CARD_VERSION}`
}
