<script setup lang="ts">
type ArticlePreview = {
  title: string
  slug?: string
  id?: number
  published?: boolean
  publishedAt: string | Date | null
}

const PAGE_SIZE = 10

const adminPrefix = computed(() => {
  const runtime = useRuntimeConfig()
  return runtime.public?.autoadmin?.pathPrefix ?? '/admin'
})

const { data, pending, error } = await useFetch('/api/autoadmin/articles', {
  query: {
    ordering: 'publishedAt:desc',
    page: 1,
    size: PAGE_SIZE,
  },
  headers: {
    referer: useRequestURL().pathname,
  } },
)

const forbidden = error.value?.statusCode === 403

if (error.value && !forbidden) {
  if (error.value.data?.data?.redirect) {
    navigateTo(error.value.data.data.redirect)
  }
  else {
    showError({
      statusCode: error.value.statusCode,
      statusMessage: error.value.statusMessage,
    })
  }
}

function extractResults(value: unknown): unknown[] {
  if (Array.isArray(value))
    return value

  if (!value || typeof value !== 'object')
    return []

  const obj = value as Record<string, unknown>

  const direct = obj.results ?? obj.items
  if (Array.isArray(direct))
    return direct

  const dataValue = obj.data
  if (dataValue && typeof dataValue === 'object') {
    const nested = (dataValue as Record<string, unknown>).results
    if (Array.isArray(nested))
      return nested
  }

  return []
}

function normalizeArticle(item: unknown): ArticlePreview | null {
  if (!item || typeof item !== 'object')
    return null

  const obj = item as Record<string, unknown>

  const id = typeof obj.id === 'number' ? obj.id : undefined
  const title = typeof obj.title === 'string' ? obj.title : null
  const slug = typeof obj.slug === 'string' ? obj.slug : undefined
  const published = typeof obj.published === 'boolean' ? obj.published : undefined

  const publishedAtRaw = obj.publishedAt
  const publishedAt = (typeof publishedAtRaw === 'string' || publishedAtRaw instanceof Date)
    ? (publishedAtRaw as string | Date)
    : null

  if (id == null || !title)
    return null

  return {
    id,
    title,
    slug,
    published,
    publishedAt,
  }
}

const articles = computed<ArticlePreview[]>(() => {
  const results = extractResults(data.value)
  return results.map(normalizeArticle).filter(Boolean) as ArticlePreview[]
})

const formatPublishedAt = (value: ArticlePreview['publishedAt']) => {
  if (!value)
    return '—'
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime()))
    return '—'

  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const isPublished = (a: ArticlePreview) => a.published !== false
</script>

<template>
  <section
    v-if="!forbidden"
    class="mt-8"
  >
    <h2 class="text-lg font-semibold text-neutral-800 dark:text-neutral-200 mb-3">
      Recent Articles
    </h2>

    <div
      v-if="pending"
      class="text-sm text-neutral-500 dark:text-neutral-400"
    >
      Loading…
    </div>

    <div
      v-else-if="articles.length"
      class="grid grid-cols-1 gap-3 md:grid-cols-2"
    >
      <div
        v-for="article in articles"
        :key="article.id"
        class="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
      >
        <div class="flex items-start justify-between gap-4">
          <div class="min-w-0">
            <NuxtLink
              :to="`${adminPrefix}/articles/update/${article.id}`"
              class="block font-semibold text-neutral-900 hover:text-accent dark:text-neutral-100 dark:hover:text-accent"
            >
              {{ article.title }}
            </NuxtLink>
            <div class="mt-2 flex flex-wrap items-center gap-2">
              <UBadge
                :color="isPublished(article) ? 'success' : 'warning'"
                variant="subtle"
              >
                {{ isPublished(article) ? 'Published' : 'Unpublished' }}
              </UBadge>
              <span class="text-xs text-neutral-500 dark:text-neutral-400">
                {{ formatPublishedAt(article.publishedAt) }}
              </span>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <NuxtLink
              v-if="article.slug"
              :to="`/news/${article.slug}`"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex h-9 w-9 items-center justify-center rounded-md bg-neutral-100 text-neutral-700 transition-colors hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
              aria-label="View article"
            >
              <UIcon
                name="lucide:eye"
                class="size-4"
              />
            </NuxtLink>
            <NuxtLink
              :to="`${adminPrefix}/articles/update/${article.id}`"
              class="inline-flex h-9 w-9 items-center justify-center rounded-md bg-neutral-100 text-neutral-700 transition-colors hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
              aria-label="Edit article"
            >
              <UIcon
                name="lucide:pencil"
                class="size-4"
              />
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <div
      v-else
      class="text-sm text-neutral-500 dark:text-neutral-400"
    >
      No recent articles found.
    </div>

    <div class="mt-5 flex justify-end">
      <NuxtLink
        :to="`${adminPrefix}/articles`"
        class="inline-flex items-center rounded-md bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700"
      >
        All Articles
      </NuxtLink>
    </div>
  </section>
</template>
