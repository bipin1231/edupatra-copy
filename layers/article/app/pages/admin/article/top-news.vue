<script setup lang="ts">
import { getAdminTitle } from '#layers/autoadmin/utils/autoadmin'

// definePageMeta({
//   layout: 'admin',
// })

useHead({
  title: `Top News | ${getAdminTitle()}`,
})

type TopNewsArticle = {
  articleId: number
  order: number
  title: string
  slug: string
  excerpt: string | null
  featureImage: string | null
  published: boolean
  publishedAt: string | null
}

type TopNewsPayload = {
  items: TopNewsArticle[]
}

type SearchPayload = {
  articles: TopNewsArticle[]
  selectedArticleIds: number[]
}

const TOP_NEWS_LIMIT = 10
const REORDER_MIME = 'application/x-nt-top-news-article-id'

const toast = useToast()
const route = useRoute()
const requestUrl = useRequestURL()

const refererHeaders = computed(() => ({
  referer: import.meta.client ? route.path : requestUrl.pathname,
}))

const { data, pending, error, refresh } = await useFetch<TopNewsPayload>('/api/autoadmin/top-news', {
  headers: refererHeaders.value,
})

if (error.value) {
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

const items = ref<TopNewsArticle[]>(data.value?.items ?? [])
const search = ref('')
const searchPending = ref(false)
const searchResults = ref<TopNewsArticle[]>([])
const saving = ref(false)
const removingArticleId = ref<number | null>(null)
const dragSourceId = ref<number | null>(null)

watch(data, (value) => {
  items.value = value?.items ?? []
})

const selectedArticleIds = computed(() => new Set(items.value.map(item => item.articleId)))
const canAddMore = computed(() => items.value.length < TOP_NEWS_LIMIT)

function formatDate(value: string | null): string {
  if (!value)
    return 'No publish date'
  const date = new Date(value)
  if (Number.isNaN(date.getTime()))
    return 'No publish date'

  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function slotLabel(index: number): string {
  if (index === 0)
    return 'Featured'
  return `Bottom ${index}`
}

function errorMessage(error: unknown): string {
  if (error instanceof Error)
    return error.message
  if (error && typeof error === 'object' && 'statusMessage' in error)
    return String((error as { statusMessage?: unknown }).statusMessage)
  return String(error)
}

async function loadSearchResults() {
  searchPending.value = true
  try {
    const result = await $fetch<SearchPayload>('/api/autoadmin/top-news/articles', {
      query: { q: search.value },
      headers: refererHeaders.value,
    })
    searchResults.value = result.articles
  }
  catch (error) {
    toast.add({
      title: 'Search failed',
      description: errorMessage(error),
      color: 'error',
    })
  }
  finally {
    searchPending.value = false
  }
}

async function addArticle(article: TopNewsArticle) {
  if (!canAddMore.value || selectedArticleIds.value.has(article.articleId))
    return

  saving.value = true
  try {
    const result = await $fetch<TopNewsPayload>('/api/autoadmin/top-news', {
      method: 'POST',
      body: { articleId: article.articleId },
      headers: refererHeaders.value,
    })
    items.value = result.items
    toast.add({ title: 'Added to Top News', color: 'success' })
  }
  catch (error) {
    toast.add({
      title: 'Could not add article',
      description: errorMessage(error),
      color: 'error',
    })
    await refresh()
  }
  finally {
    saving.value = false
  }
}

async function persistOrder(nextItems: TopNewsArticle[]) {
  saving.value = true
  try {
    const result = await $fetch<TopNewsPayload>('/api/autoadmin/top-news', {
      method: 'PUT',
      body: { articleIds: nextItems.map(item => item.articleId) },
      headers: refererHeaders.value,
    })
    items.value = result.items
    toast.add({ title: 'Top News order saved', color: 'success' })
  }
  catch (error) {
    toast.add({
      title: 'Could not save order',
      description: errorMessage(error),
      color: 'error',
    })
    await refresh()
  }
  finally {
    saving.value = false
  }
}

async function removeArticle(article: TopNewsArticle) {
  if (!confirm(`Remove "${article.title}" from Top News?`))
    return

  removingArticleId.value = article.articleId
  try {
    const result = await $fetch<TopNewsPayload>(`/api/autoadmin/top-news/${article.articleId}`, {
      method: 'DELETE',
      headers: refererHeaders.value,
    })
    items.value = result.items
    toast.add({ title: 'Removed from Top News', color: 'success' })
  }
  catch (error) {
    toast.add({
      title: 'Could not remove article',
      description: errorMessage(error),
      color: 'error',
    })
    await refresh()
  }
  finally {
    removingArticleId.value = null
  }
}

function onReorderDragStart(event: DragEvent, article: TopNewsArticle) {
  dragSourceId.value = article.articleId
  event.dataTransfer!.effectAllowed = 'move'
  event.dataTransfer!.setData(REORDER_MIME, String(article.articleId))
  event.dataTransfer!.setData('text/plain', String(article.articleId))
}

function onReorderDragEnd() {
  dragSourceId.value = null
}

function onReorderDragOver(event: DragEvent) {
  event.preventDefault()
  event.dataTransfer!.dropEffect = 'move'
}

function onReorderDrop(event: DragEvent, targetArticle: TopNewsArticle) {
  event.preventDefault()
  event.stopPropagation()

  const raw = event.dataTransfer?.getData(REORDER_MIME) || event.dataTransfer?.getData('text/plain')
  const sourceId = Number(raw)
  if (!Number.isFinite(sourceId) || sourceId === targetArticle.articleId)
    return

  const list = [...items.value]
  const fromIndex = list.findIndex(item => item.articleId === sourceId)
  const toIndex = list.findIndex(item => item.articleId === targetArticle.articleId)
  if (fromIndex < 0 || toIndex < 0)
    return

  const [removed] = list.splice(fromIndex, 1)
  list.splice(toIndex, 0, removed!)
  items.value = list.map((item, index) => ({ ...item, order: index }))
  void persistOrder(items.value)
}
</script>

<template>
  <AutoAdmin>
    <section class="space-y-8">
      <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="text-2xl font-bold text-neutral-950 dark:text-neutral-50">
            Top News
          </h1>
          <p class="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Choose up to 10 articles. Slot 1 becomes the homepage featured story, and the rest fill the homepage grid in order.
          </p>
        </div>

        <UBadge
          color="neutral"
          variant="subtle"
          class="w-fit"
        >
          {{ items.length }} / {{ TOP_NEWS_LIMIT }} selected
        </UBadge>
      </div>

      <section class="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div class="flex flex-col gap-3 md:flex-row">
          <UInput
            v-model="search"
            placeholder="Search published articles by title"
            class="min-w-0 flex-1"
            @keydown.enter.prevent="loadSearchResults"
          />
          <UButton
            icon="i-lucide-search"
            :loading="searchPending"
            @click="loadSearchResults"
          >
            Search
          </UButton>
        </div>

        <div
          v-if="searchResults.length > 0"
          class="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2"
        >
          <div
            v-for="article in searchResults"
            :key="article.articleId"
            class="flex items-start justify-between gap-4 rounded-md border border-neutral-200 p-3 dark:border-neutral-800"
          >
            <div class="min-w-0">
              <p class="font-medium text-neutral-950 dark:text-neutral-50">
                {{ article.title }}
              </p>
              <p class="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                {{ formatDate(article.publishedAt) }}
              </p>
            </div>

            <UButton
              size="sm"
              icon="i-lucide-plus"
              :disabled="!canAddMore || selectedArticleIds.has(article.articleId)"
              :loading="saving"
              @click="addArticle(article)"
            >
              {{ selectedArticleIds.has(article.articleId) ? 'Added' : 'Add' }}
            </UButton>
          </div>
        </div>
      </section>

      <section>
        <div
          v-if="pending"
          class="text-sm text-neutral-500 dark:text-neutral-400"
        >
          Loading Top News…
        </div>

        <div
          v-else-if="items.length === 0"
          class="rounded-lg border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400"
        >
          No Top News articles selected yet. Search above to add articles.
        </div>

        <div
          v-else
          class="space-y-3"
        >
          <article
            v-for="(article, index) in items"
            :key="article.articleId"
            draggable="true"
            class="flex gap-4 rounded-lg border border-neutral-200 bg-white p-4 shadow-sm transition dark:border-neutral-800 dark:bg-neutral-900"
            :class="dragSourceId === article.articleId ? 'opacity-50' : ''"
            @dragstart="onReorderDragStart($event, article)"
            @dragend="onReorderDragEnd"
            @dragover="onReorderDragOver"
            @drop="onReorderDrop($event, article)"
          >
            <div class="flex shrink-0 flex-col items-center gap-2">
              <UIcon
                name="i-lucide-grip-vertical"
                class="size-5 cursor-grab text-neutral-400"
              />
              <UBadge
                color="primary"
                variant="subtle"
              >
                {{ slotLabel(index) }}
              </UBadge>
            </div>

            <NuxtImg
              v-if="article.featureImage"
              :src="article.featureImage"
              :alt="article.title"
              width="120"
              height="80"
              class="hidden aspect-3/2 w-28 rounded-md object-cover sm:block"
              loading="lazy"
            />

            <div class="min-w-0 flex-1">
              <h2 class="font-semibold text-neutral-950 dark:text-neutral-50">
                {{ article.title }}
              </h2>
              <div class="mt-2 flex flex-wrap items-center gap-2">
                <UBadge
                  :color="article.published ? 'success' : 'warning'"
                  variant="subtle"
                >
                  {{ article.published ? 'Published' : 'Unpublished' }}
                </UBadge>
                <span class="text-xs text-neutral-500 dark:text-neutral-400">
                  {{ formatDate(article.publishedAt) }}
                </span>
              </div>
            </div>

            <div class="flex shrink-0 items-start gap-2">
              <UButton
                :to="`/news/${article.slug}`"
                target="_blank"
                rel="noopener noreferrer"
                icon="i-lucide-eye"
                color="neutral"
                variant="ghost"
                aria-label="View article"
              />
              <UButton
                icon="i-lucide-trash-2"
                color="error"
                variant="ghost"
                aria-label="Remove from Top News"
                :loading="removingArticleId === article.articleId"
                @click="removeArticle(article)"
              />
            </div>
          </article>
        </div>
      </section>
    </section>
  </AutoAdmin>
</template>
