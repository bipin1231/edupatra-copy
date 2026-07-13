<template>
  <div
    v-if="obj"
    class="main"
  >
    <div class="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
      <article
        ref="articleRoot"
        class="min-w-0 flex-1"
      >
        <!-- Header -->
        <header class="mb-8">
          <h1 class="heading">
            {{ obj.title }}
          </h1>
          <p
            v-if="obj.subtitle"
            class="text-xl text-neutral-600 dark:text-neutral-300 mt-3 max-w-3xl whitespace-pre-wrap"
          >
            {{ obj.subtitle }}
          </p>

          <!-- Date -->
          <!-- <div
            v-if="obj.publishedAt"
            class="mb-4"
          >
            <NuxtTime
              :datetime="obj.publishedAt"
              date-style="long"
              class="text-sm text-neutral-500 dark:text-neutral-400"
            />
          </div> -->
        </header>

        <!-- Feature content (rich) replaces header image when set -->
        <!-- eslint-disable vue/no-v-html -->
        <div
          v-if="obj.featureContent?.trim()"
          class="article-body prose dark:prose-invert max-w-none mb-8"
          v-html="obj.featureContent"
        />
        <!-- eslint-enable vue/no-v-html -->
        <!-- Header / hero image (only when no feature content) -->
        <figure
          v-else-if="obj.headerImage"
          class="mb-8"
        >
          <NuxtImg
            :src="obj.headerImage"
            :alt="obj.headerImageCaption?.trim() || obj.title"
            class="max-h-156 w-full"
            width="1200"
            height="675"
            loading="lazy"
          />
          <figcaption
            v-if="obj.headerImageCaption?.trim()"
            class="text-neutral-500 dark:text-neutral-400"
          >
            {{ obj.headerImageCaption.trim() }}
          </figcaption>
        </figure>

        <!-- eslint-disable vue/no-v-html -->
        <div
          class="prose prose-lg dark:prose-invert max-w-none mb-8 text-neutral-800 dark:text-neutral-100"
          v-html="obj.content"
        />
        <!-- eslint-enable vue/no-v-html -->

        <footer class="border-t border-neutral-200 dark:border-neutral-700 pt-6 mt-8">
          <!-- Last Updated -->
          <div
            v-if="obj.updatedAt && obj.publishedAt && new Date(obj.updatedAt).getDate() !== new Date(obj.publishedAt).getDate()"
            class="mb-4 text-sm text-neutral-500 dark:text-neutral-400"
          >
            Last updated on
            <NuxtTime
              :datetime="obj.updatedAt"
              date-style="long"
              class="text-sm text-neutral-500 dark:text-neutral-400"
            />
          </div>
        </footer>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  slug?: string
}>()

function getLastPathSegment(path: string): string {
  // Replace one or more trailing slashes with an empty string, then split
  return path.replace(/\/+$/, '').split('/').pop() || ''
}

const articleSlug = props.slug || getLastPathSegment(useRoute().path)

type ArticleDetail = {
  title: string
  subtitle?: string | null
  content: string
  excerpt?: string | null
  featureContent?: string | null
  headerImage?: string | null
  headerImageCaption?: string | null
  featureImage?: string | null
  publishedAt?: string | Date | null
  updatedAt?: string | Date | null
}

const { data: obj, error } = await useFetch<ArticleDetail>(`/api/article/${articleSlug}/meta`)
if (error.value) {
  showError({ statusCode: error.value.statusCode, statusMessage: error.value.statusMessage })
}

useSeoMeta({
  title: obj.value?.title,
  description: obj.value?.excerpt || '',
  ogTitle: obj.value?.title,
  ogDescription: obj.value?.excerpt || '',
  ogImage: obj.value?.featureImage,
})

const articleRoot = useTemplateRef('articleRoot')
useArticleEmbeds(articleRoot, () => obj.value?.content)
</script>
