const EXCERPT_LENGTH = 200

export function stripHtml(content: string) {
  return content
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function getExcerpt(content: string, maxLength = EXCERPT_LENGTH) {
  const plainText = stripHtml(content)
  if (plainText.length <= maxLength) {
    return plainText
  }
  return `${plainText.slice(0, maxLength).trim()}...`
}

export function getFirstImageFromContent(content: string) {
  const match = content.match(/<img[^>]+src=["']([^"']+)["']/i)
  return match?.[1] ?? null
}

export function resolveArticleUrl(slug: string) {
  const baseUrl = process.env.NUXT_PUBLIC_BASE_URL || 'https://edupatra.com'
  return `${baseUrl.replace(/\/+$/, '')}/news/${slug}/`
}

export function resolveNoticeUrl(slug: string) {
  const baseUrl = process.env.NUXT_PUBLIC_BASE_URL || 'https://edupatra.com'
  return `${baseUrl.replace(/\/+$/, '')}/notice/${slug}/`
}

export function resolveCartoonUrl(slug: string) {
  const baseUrl = process.env.NUXT_PUBLIC_BASE_URL || 'https://edupatra.com'
  return `${baseUrl.replace(/\/+$/, '')}/cartoon/${slug}/`
}
