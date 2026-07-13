<script setup lang="ts">
interface Article {
  slug: string
  title: string
  excerpt?: string | null
  featureImage: string | null
  categorySlug?: string | null
  categoryName?: string | null
  subcategorySlug?: string | null
  subcategoryName?: string | null
  byline?: string | null
  hasFeaturedContent?: boolean
}

const props = withDefaults(
  defineProps<{
    featured: Article | null
    sidebar: Article[]
    /** Full-width hero image; no sidebar column. */
    fullWidth?: boolean
  }>(),
  { fullWidth: false },
)

const logoSrc = '/brand/nepali-times.png'
const logoAlt = 'Nepali Times'

const activeFeatureContent = ref<string | null>(null)
const loadingFeatureContent = ref(false)

watch(() => props.featured?.slug, () => {
  activeFeatureContent.value = null
  loadingFeatureContent.value = false
})

/** YouTube embed src → autoplay when featured hero is clicked. */
function autoplayYoutubeEmbeds(html: string): string {
  return html.replace(
    /\bsrc=(["'])(https?:\/\/(?:www\.)?(?:youtube(?:-nocookie)?)\.com\/embed\/[^"']+)\1/gi,
    (_, q, src) => {
      try {
        const url = new URL(src)
        url.searchParams.set('autoplay', '1')
        url.searchParams.set('playsinline', '1')
        url.searchParams.delete('mute')
        return `src=${q}${url}${q}`
      }
      catch {
        return `src=${q}${src}${q}`
      }
    },
  )
}

async function loadFeaturedContent() {
  const slug = props.featured?.slug
  if (!slug || loadingFeatureContent.value || activeFeatureContent.value)
    return

  loadingFeatureContent.value = true
  try {
    const data = await $fetch<{ featureContent?: string | null }>(`/api/article/${encodeURIComponent(slug)}/meta`)
    const html = data.featureContent?.trim()
    if (html)
      activeFeatureContent.value = autoplayYoutubeEmbeds(html)
  }
  finally {
    loadingFeatureContent.value = false
  }
}

function onFeaturedMediaClick() {
  if (props.featured?.hasFeaturedContent && !activeFeatureContent.value)
    void loadFeaturedContent()
}

function creditLine(article: Article): string | null {
  return article.byline?.trim() || null
}

function categoryFor(article: Article): { name: string, slug: string } | null {
  if (article.subcategoryName && article.subcategorySlug)
    return { name: article.subcategoryName, slug: article.subcategorySlug }
  if (article.categoryName && article.categorySlug)
    return { name: article.categoryName, slug: article.categorySlug }
  return null
}
</script>

<template>
  <section
    v-if="featured"
    :class="
      props.fullWidth
        ? 'mb-10 border-b border-neutral-200 pb-10 dark:border-neutral-700 lg:mb-12 lg:pb-12'
        : 'mb-2 lg:mb-12'
    "
  >
    <div
      :class="props.fullWidth ? 'flex flex-col gap-6' : 'flex flex-col gap-6 lg:flex-row lg:items-stretch lg:gap-5'"
    >
      <div
        :class="[
          props.fullWidth ? 'flex min-w-0 w-full flex-col' : 'flex min-w-0 flex-[1.08] flex-col lg:max-w-none',
          !props.fullWidth ? 'border-b border-neutral-200 pb-6 dark:border-neutral-700 lg:border-b-0 lg:pb-0' : '',
        ]"
      >
        <NuxtLink
          v-if="!featured.hasFeaturedContent"
          :to="`/news/${featured.slug}`"
          aria-label="Read article"
          :class="[
            'relative mx-auto block w-full overflow-hidden bg-neutral-100 dark:bg-neutral-900',
            props.fullWidth ? 'max-w-none' : 'max-w-176',
          ]"
        >
          <div
            v-if="featured.featureImage"
            class="relative aspect-2/1 w-full"
          >
            <NuxtImg
              :src="featured.featureImage"
              :alt="featured.title"
              class="absolute inset-0 size-full object-cover transition-transform duration-300 hover:scale-[1.01]"
              :width="props.fullWidth ? 1200 : 704"
              :height="props.fullWidth ? 600 : 352"
              :sizes="props.fullWidth ? '(max-width: 1024px) 100vw, 1200px' : '(max-width: 1024px) 100vw, 704px'"
              loading="eager"
              fetchpriority="high"
            />
          </div>
          <div
            v-else
            class="box-border flex aspect-2/1 w-full items-center justify-center overflow-hidden border border-neutral-200 bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900"
          >
            <img
              :src="logoSrc"
              :alt="logoAlt"
              class="h-20 w-auto max-w-[55%] object-contain grayscale sm:h-24 md:h-28"
            >
          </div>
        </NuxtLink>

        <div
          v-else
          :role="activeFeatureContent ? undefined : 'button'"
          :tabindex="activeFeatureContent ? -1 : 0"
          :aria-label="activeFeatureContent ? undefined : `Play ${featured.title}`"
          :aria-busy="loadingFeatureContent || undefined"
          :class="[
            'relative mx-auto block w-full bg-neutral-100 dark:bg-neutral-900',
            props.fullWidth ? 'max-w-none' : 'max-w-176',
            activeFeatureContent ? '' : 'overflow-hidden',
            !activeFeatureContent ? 'cursor-pointer' : '',
          ]"
          @click="onFeaturedMediaClick"
        >
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div
            v-if="activeFeatureContent"
            class="feature-content relative aspect-video w-full leading-none **:m-0 **:p-0 [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:size-full! [&_iframe]:aspect-auto! [&_iframe]:border-0"
            v-html="activeFeatureContent"
          />
          <div
            v-else-if="featured.featureImage"
            class="relative aspect-2/1 w-full"
          >
            <NuxtImg
              :src="featured.featureImage"
              :alt="featured.title"
              class="absolute inset-0 size-full object-cover"
              :width="props.fullWidth ? 1200 : 704"
              :height="props.fullWidth ? 600 : 352"
              :sizes="props.fullWidth ? '(max-width: 1024px) 100vw, 1200px' : '(max-width: 1024px) 100vw, 704px'"
              loading="eager"
              fetchpriority="high"
            />
            <div
              v-if="loadingFeatureContent"
              class="absolute inset-0 flex items-center justify-center bg-neutral-950/40"
              aria-hidden="true"
            >
              <UIcon
                name="lucide:loader-circle"
                class="size-12 animate-spin text-white"
              />
            </div>
            <div
              v-else
              class="pointer-events-none absolute inset-0 flex items-center justify-center bg-neutral-950/30"
              aria-hidden="true"
            >
              <UIcon
                name="lucide:circle-play"
                class="size-14 text-white drop-shadow-md sm:size-16"
              />
            </div>
          </div>
          <div
            v-else
            class="box-border flex aspect-2/1 w-full items-center justify-center overflow-hidden border border-neutral-200 bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900"
          >
            <img
              :src="logoSrc"
              :alt="logoAlt"
              class="h-20 w-auto max-w-[55%] object-contain grayscale sm:h-24 md:h-28"
            >
          </div>
        </div>

        <!-- <NuxtLink
          v-if="categoryFor(featured)"
          :to="`/category/${categoryFor(featured)!.slug}`"
          class="mt-4 inline-flex text-sm uppercase text-neutral-600 transition-opacity hover:opacity-70 dark:text-neutral-400 font-sans -mb-4"
          data-disable-active-color
        >
          {{ categoryFor(featured)!.name }}
        </NuxtLink> -->

        <!-- <span
          class="mt-4 inline-flex text-sm uppercase text-neutral-600 dark:text-neutral-400 font-sans -mb-4"
        >
          {{ categoryFor(featured)!.name }}
        </span> -->

        <NuxtLink
          :to="`/news/${featured.slug}`"
          class="group mt-4 block"
        >
          <h2
            class="text-2xl md:text-3xl lg:text-4xl font-semibold leading-snug tracking-tight text-neutral-950 dark:text-neutral-50 group-hover:opacity-70 transition-opacity"
          >
            {{ featured.title }}
          </h2>
        </NuxtLink>
        <NuxtLink
          v-if="featured.excerpt?.trim()"
          :to="`/news/${featured.slug}`"
          data-disable-active-color
          :class="[
            'mt-1 w-full leading-relaxed text-neutral-600 dark:text-neutral-400 font-sans',
            props.fullWidth ? '' : 'max-w-xl',
          ]"
        >
          {{ featured.excerpt.trim() }}
        </NuxtLink>
        <NuxtLink
          v-if="creditLine(featured)"
          :to="`/news/${featured.slug}`"
          data-disable-active-color
          :class="[
            'mt-3 w-full text-sm text-neutral-700 dark:text-neutral-300 font-semibold font-sans',
            props.fullWidth ? '' : 'max-w-xl',
          ]"
        >
          {{ creditLine(featured) }}
        </NuxtLink>
      </div>

      <!-- Sidebar: mobile = image on top + text below (like ArticleCard homeBottom); sm+ = text left / thumb right -->
      <div
        v-if="!props.fullWidth && sidebar.length > 0"
        class="flex min-w-0 flex-[1.02] flex-col justify-center"
      >
        <div
          v-for="(item, index) in sidebar"
          :key="item.slug"
          :class="[
            'border-neutral-200 pb-6 dark:border-neutral-700 border-b mb-6',
            index === sidebar.length - 1 ? 'lg:border-b-0 lg:mb-0' : '',
          ]"
        >
          <NuxtLink
            :to="`/news/${item.slug}`"
            class="group flex flex-col sm:flex-row sm:items-start sm:gap-4"
          >
            <div
              v-if="item.featureImage"
              class="relative order-1 aspect-5/3 w-full shrink-0 overflow-hidden bg-neutral-100 sm:order-2 sm:aspect-4/3 sm:w-52 sm:shrink-0 md:w-60 dark:bg-neutral-900"
            >
              <NuxtImg
                :src="item.featureImage"
                :alt="item.title"
                class="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                width="480"
                height="360"
                sizes="(max-width: 639px) 100vw, 240px"
                loading="lazy"
              />
              <div
                v-if="item.hasFeaturedContent"
                class="pointer-events-none absolute right-2 top-2 rounded-full"
                aria-hidden="true"
              >
                <UIcon
                  name="lucide:circle-play"
                  class="text-white drop-shadow-md size-8 -mb-1.5"
                />
              </div>
            </div>
            <div
              v-else
              class="box-border order-1 flex aspect-5/3 w-full shrink-0 items-center justify-center overflow-hidden border border-neutral-200 bg-neutral-100 sm:order-2 sm:aspect-4/3 sm:w-52 sm:shrink-0 md:w-60 dark:border-neutral-700 dark:bg-neutral-900"
            >
              <img
                :src="logoSrc"
                :alt="logoAlt"
                class="h-12 w-auto max-w-[75%] object-contain grayscale sm:h-14"
              >
            </div>
            <div class="order-2 mt-4 min-w-0 flex-1 sm:order-1 sm:mt-0">
              <span
                v-if="categoryFor(item)"
                class="mb-1 inline-flex text-sm uppercase text-neutral-600 dark:text-neutral-400 font-sans"
              >
                {{ categoryFor(item)!.name }}
              </span>
              <h3
                class="text-2xl font-semibold leading-snug text-neutral-950 dark:text-neutral-100 group-hover:opacity-70 transition-opacity"
              >
                {{ item.title }}
              </h3>
              <p
                v-if="item.excerpt?.trim()"
                class="font-sans mt-2 line-clamp-3 leading-relaxed text-neutral-600 dark:text-neutral-400"
              >
                {{ item.excerpt.trim() }}
              </p>
              <p
                v-if="creditLine(item)"
                class="mt-3 text-sm text-neutral-700 dark:text-neutral-300 font-semibold font-sans"
              >
                {{ creditLine(item) }}
              </p>
            </div>
          </NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>
