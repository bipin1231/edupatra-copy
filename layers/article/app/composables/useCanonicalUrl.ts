import type { MaybeRefOrGetter } from 'vue'
import { toValue } from 'vue'

/**
 * Sets `rel=canonical` and `og:url` for an absolute URL on the current site.
 */
export function useCanonicalUrl(
  path: MaybeRefOrGetter<string>,
  options?: { page?: MaybeRefOrGetter<number | string | undefined> },
) {
  const requestURL = useRequestURL()

  const href = computed(() => {
    const rawPath = toValue(path)
    const pathname = rawPath.startsWith('/') ? rawPath : `/${rawPath}`
    const url = new URL(pathname, requestURL.origin)

    const page = options?.page != null ? Number(toValue(options.page)) : 1
    if (Number.isFinite(page) && page > 1)
      url.searchParams.set('page', String(page))

    return url.href
  })

  useHead({
    link: computed(() => [{ rel: 'canonical', href: href.value }]),
  })

  useSeoMeta({
    ogUrl: href,
  })
}
