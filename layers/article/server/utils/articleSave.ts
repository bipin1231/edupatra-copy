/** True when paragraph inner HTML has no meaningful content (TipTap empty lines). */
function isEmptyParagraphInner(inner: string): boolean {
  const withoutBreaks = inner.replace(/<br[^>]*\/?>/gi, '').trim()
  if (!withoutBreaks)
    return true

  const text = withoutBreaks
    .replace(/&nbsp;|&#160;|&#xA0;/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\u00A0/g, ' ')
    .trim()

  return text === ''
}

export function stripEmptyParagraphs(html: string): string {
  return html.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (match, inner: string) => {
    return isEmptyParagraphInner(inner) ? '' : match
  }).trim()
}

export function normalizeArticleSaveInput(data: Record<string, unknown>): Record<string, unknown> {
  if (!('featureContent' in data) || typeof data.featureContent !== 'string')
    return data

  const cleaned = stripEmptyParagraphs(data.featureContent)
  return {
    ...data,
    featureContent: cleaned || null,
  }
}
