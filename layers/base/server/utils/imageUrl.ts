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

export type CdnImageSize = 'snippet' | 'og' | 'header' | 'square' | '800x500' | 'full' | 'thumb' | 'generated'

// Target dimensions per size, mirroring the legacy renditions. `cover` crops to the
// exact box; `contain` preserves the full image (used where cropping would hurt, e.g. cartoons).
const CDN_IMAGE_SIZES: Record<CdnImageSize, { width: number, height: number, fit: 'cover' | 'contain' }> = {
  snippet: { width: 300, height: 180, fit: 'cover' },
  og: { width: 1200, height: 630, fit: 'cover' },
  header: { width: 1000, height: 525, fit: 'cover' },
  square: { width: 250, height: 250, fit: 'cover' },
  '800x500': { width: 800, height: 500, fit: 'cover' },
  full: { width: 1200, height: 882, fit: 'contain' },
  thumb: { width: 600, height: 441, fit: 'contain' },
  // Generated article title cards (nuxt-og-image, 1200x628): kept at native size so the
  // text is never upscaled or cropped; only the format changes (WebP/AVIF).
  generated: { width: 1200, height: 628, fit: 'contain' },
}

function getImageResizeBaseUrl() {
  return (process.env.NUXT_PUBLIC_IMAGE_RESIZE_URL || 'https://edupatra.com').replace(/\/+$/, '')
}

/**
 * Wraps an image in a full Cloudflare Image Transformation URL at the given size, e.g.
 * `https://edupatra.com/cdn-cgi/image/width=300,height=180,fit=cover,format=auto/<source>`.
 * Accepts either a raw media path or an already-absolute URL.
 */
export function buildCdnImageUrl(path: string | null | undefined, size: CdnImageSize) {
  const sourceUrl = buildImageUrl(path)
  if (!sourceUrl) {
    return null
  }
  const { width, height, fit } = CDN_IMAGE_SIZES[size]
  const options = `width=${width},height=${height},fit=${fit},format=auto`
  return `${getImageResizeBaseUrl()}/cdn-cgi/image/${options}/${sourceUrl}`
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
