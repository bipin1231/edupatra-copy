import { slugify } from '#layers/autoadmin/utils/string'

/** True when text has characters outside ASCII after stripping diacritics (e.g. Nepali). */
function needsEnglishTranslation(text: string): boolean {
  const normalized = text
    .normalize('NFD')
    .replace(/[\u0300-\u036F]/g, '')
  return /[^\x00-\x7F]/.test(normalized)
}

async function translateToEnglish(text: string): Promise<string> {
  const url = new URL('https://translate.googleapis.com/translate_a/single')
  url.searchParams.set('client', 'gtx')
  url.searchParams.set('sl', 'auto')
  url.searchParams.set('tl', 'en')
  url.searchParams.set('dt', 't')
  url.searchParams.set('q', text)

  const response = await fetch(url.toString())
  if (!response.ok) {
    throw new Error(`Google Translate request failed (${response.status})`)
  }

  const data = await response.json() as unknown
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    throw new Error('Unexpected Google Translate response')
  }

  const translated = data[0]
    .filter((part): part is [string, ...unknown[]] => Array.isArray(part) && typeof part[0] === 'string')
    .map(part => part[0])
    .join('')

  if (!translated.trim()) {
    throw new Error('Google Translate returned an empty translation')
  }

  return translated
}

/** Build a URL-safe slug. Non-Latin text (e.g. Nepali) is translated to English first. */
export async function slugFromText(text: string): Promise<string> {
  const trimmed = text.trim()
  if (!trimmed) {
    return ''
  }

  if (!needsEnglishTranslation(trimmed)) {
    return slugify(trimmed)
  }

  try {
    return slugify(await translateToEnglish(trimmed))
  }
  catch {
    return slugify(trimmed)
  }
}

/** Debounce helper for slug watchers (avoids translating on every keystroke). */
export function createDebouncedSlugger(delayMs = 400) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let requestId = 0

  return {
    schedule(text: string, apply: (slug: string) => void | Promise<void>) {
      if (timer) {
        clearTimeout(timer)
        timer = undefined
      }

      const trimmed = text.trim()
      if (!trimmed) {
        requestId++
        void apply('')
        return
      }

      if (!needsEnglishTranslation(trimmed)) {
        requestId++
        void apply(slugify(trimmed))
        return
      }

      const currentRequestId = ++requestId
      timer = setTimeout(async () => {
        const slug = await slugFromText(trimmed)
        if (currentRequestId === requestId) {
          await apply(slug)
        }
      }, delayMs)
    },
    cancel() {
      if (timer) {
        clearTimeout(timer)
        timer = undefined
      }
      requestId++
    },
  }
}
