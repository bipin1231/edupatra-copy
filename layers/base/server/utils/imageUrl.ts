export type ImageRendition =
  | 'snippet'
  | 'og'
  | 'header'
  | 'square'
  | '800x500'
  | 'full'
  | 'thumb'

const RENDITION_FILTERS: Record<ImageRendition, string> = {
  snippet: 'crop__300x180',
  og: 'crop__1200x630',
  header: 'thumbnail__1000x525',
  square: 'thumbnail__250x250',
  '800x500': 'crop__800x500',
  full: 'thumbnail__1200x882',
  thumb: 'thumbnail__600x441',
}

function getPublicMediaBaseUrl() {
  return (
    process.env.NUXT_R2_PUBLIC_URL
    || process.env.NUXT_S3_PUBLIC_URL
    || process.env.NUXT_S3_MEDIA_URL
    || 'https://media.edupatra.com/'
  ).replace(/\/+$/, '')
}

function splitPath(path: string) {
  const normalized = path.replace(/^\/+/, '')
  const lastSlash = normalized.lastIndexOf('/')
  if (lastSlash === -1) {
    return { directory: '', filename: normalized }
  }
  return {
    directory: normalized.slice(0, lastSlash),
    filename: normalized.slice(lastSlash + 1),
  }
}

function buildSizedUrl(path: string, rendition: ImageRendition) {
  const filter = RENDITION_FILTERS[rendition]
  const { directory, filename } = splitPath(path)
  const dotIndex = filename.lastIndexOf('.')
  const stem = dotIndex > 0 ? filename.slice(0, dotIndex) : filename
  const sizedStem = `${stem}-${filter.replace('__', '-')}`
  const sizedPath = directory
    ? `${directory}/${sizedStem}/${filename}`
    : `${sizedStem}/${filename}`
  return `${getPublicMediaBaseUrl()}/__sized__/${sizedPath}`
}

export function buildImageUrl(path: string | null | undefined, rendition?: ImageRendition) {
  if (!path) {
    return null
  }
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }
  const normalizedPath = path.replace(/^\/+/, '').replace(/^media\//, '')
  if (rendition) {
    return buildSizedUrl(normalizedPath, rendition)
  }
  return `${getPublicMediaBaseUrl()}/${normalizedPath}`
}

export function buildLargeThumbnailUrl(path: string | null | undefined) {
  return buildImageUrl(path, '800x500')
}

/** Resolve relative media paths on a public API payload (leaves admin raw paths alone). */
export function resolveImageFields<T extends Record<string, unknown>>(
  item: T,
  fields: readonly (keyof T & string)[],
): T {
  const resolved = { ...item }
  for (const field of fields) {
    const value = resolved[field]
    if (value === undefined) {
      continue
    }
    resolved[field] = buildImageUrl(
      typeof value === 'string' || value === null ? value : null,
    ) as T[keyof T]
  }
  return resolved
}

export function resolvePaginatedImageFields<T extends Record<string, unknown>>(
  payload: { results: T[], pagination: unknown },
  fields: readonly (keyof T & string)[],
) {
  return {
    ...payload,
    results: payload.results.map(item => resolveImageFields(item, fields)),
  }
}

