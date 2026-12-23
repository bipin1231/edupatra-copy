import { buildCdnImageUrl } from '#layers/base/server/utils/imageUrl'
import type { CdnImageSize } from '#layers/base/server/utils/imageUrl'
import { generatedOgImagePath } from '#shared/utils/generatedImage'

/**
 * Card image for the mobile API: the uploaded image resized to `size`, or, when the
 * article has none, its generated title card (the same image the website shows and uses
 * as og:image) at native 1200x628, so the Devanagari title stays sharp.
 */
export function mobileArticleImageUrl(
  article: { slug: string, title: string },
  imagePath: string | null | undefined,
  size: CdnImageSize,
) {
  if (imagePath?.trim()) {
    return buildCdnImageUrl(imagePath, size)
  }
  // The site zone serves both the nuxt-og-image route and /cdn-cgi/image resizing.
  const site = (process.env.NUXT_PUBLIC_IMAGE_RESIZE_URL || 'https://edupatra.com').replace(/\/+$/, '')
  return buildCdnImageUrl(`${site}${generatedOgImagePath(article.title, `/news/${article.slug}`)}`, 'generated')
}
