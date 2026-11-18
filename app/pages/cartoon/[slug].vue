<template>
  <article
    v-if="cartoon"
    class="main"
  >
    <header class="mb-6 border-b border-neutral-200 dark:border-neutral-700 pb-4">
      <h1 class="heading mb-4">
        कार्टून : {{ toNepaliNumber(cartoon.number) }}
      </h1>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="inline-flex items-center justify-center w-10 h-10 bg-[#1877f2] hover:bg-[#166fe5] text-white transition-colors"
          aria-label="Share on Facebook"
          @click="shareOnFacebook"
        >
          <UIcon
            name="lucide:facebook"
            class="size-5"
          />
        </button>

        <button
          type="button"
          class="inline-flex items-center justify-center w-10 h-10 bg-[#8bc34a] hover:bg-[#7cb342] text-white transition-colors"
          aria-label="Share"
          @click="shareCartoon"
        >
          <UIcon
            name="lucide:share-2"
            class="size-5"
          />
        </button>
      </div>
    </header>

    <!-- provider="cloudflare" disabled: absolute media URLs -->
    <NuxtImg
      :src="cartoon.thumb"
      :alt="cartoon.title"
      class="w-full h-auto mb-10"
      width="1200"
      height="882"
      loading="lazy"
    />

    <section class="border-t border-neutral-200 dark:border-neutral-700 pt-6">
      <NuxtLink
        to="/cartoon"
        class="text-2xl font-semibold text-neutral-900 dark:text-neutral-100 hover:text-accent transition-colors"
      >
        अन्य कार्टूनहरु
      </NuxtLink>
    </section>
  </article>
</template>

<script setup lang="ts">
import { getCartoonBySlug, toNepaliNumber } from '~/data/cartoons'

const route = useRoute()
const slug = route.params.slug as string
const cartoon = getCartoonBySlug(slug)

if (!cartoon) {
  showError({
    statusCode: 404,
    statusMessage: 'Cartoon not found',
  })
}
function getShareUrl(): string {
  if (import.meta.client)
    return window.location.href

  const requestUrl = useRequestURL()
  return requestUrl.href
}

function shareOnFacebook() {
  const shareUrl = encodeURIComponent(getShareUrl())
  window.open(`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`, '_blank', 'width=600,height=400')
}

async function shareCartoon() {
  const shareUrl = getShareUrl()
  const shareData = {
    title: `कार्टून : ${toNepaliNumber(cartoon!.number)}`,
    text: cartoon!.title,
    url: shareUrl,
  }

  if (import.meta.client && navigator.share) {
    try {
      await navigator.share(shareData)
      return
    }
    catch {
      // Fall through to clipboard copy.
    }
  }

  if (import.meta.client && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(shareUrl)
  }
}

applyPageSeo(() => ({
  title: `कार्टून : ${toNepaliNumber(cartoon!.number)}`,
  description: cartoon?.title || `Edupatra कार्टून ${toNepaliNumber(cartoon!.number)}`,
  image: cartoon?.thumb,
  jsonLdType: 'WebPage',
}))
</script>
