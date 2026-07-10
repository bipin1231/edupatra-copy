<template>
  <div class="main">
    <!-- Featured -->
    <Featured :obj="featured" />

    <!-- Next 6 -->
    <section
      v-if="nextSix.length > 0"
      class="mb-14"
    >
      <div class="grid gap-5 lg:grid-cols-3 sm:grid-cols-1 md:grid-cols-2">
        <ArticleCard
          v-for="article in nextSix"
          :key="article.slug"
          :obj="article"
        />
      </div>
    </section>

    <!-- Remaining grouped by category -->
    <section
      v-for="group in remainingByCategory"
      :key="group.categorySlug"
      class="mb-14"
    >
      <div class="flex items-baseline justify-between gap-4 mb-4">
        <NuxtLink
          :to="`/category/${group.categorySlug}`"
          class="text-2xl font-bold text-neutral-900 dark:text-neutral-100 hover:text-accent transition-colors"
        >
          {{ group.categoryName }}
        </NuxtLink>

        <NuxtLink
          :to="`/category/${group.categorySlug}`"
          class="text-sm text-neutral-600 dark:text-neutral-400 hover:text-accent transition-colors min-w-16"
        >
          View all
        </NuxtLink>
      </div>

      <div class="grid gap-5 lg:grid-cols-3 sm:grid-cols-1 md:grid-cols-2">
        <ArticleCard
          v-for="article in group.articles"
          :key="article.slug"
          :obj="article"
        />
      </div>
    </section>

    <div
      v-if="!items.length"
      class="text-center py-12"
    >
      <p class="text-neutral-500 dark:text-neutral-400">
        No articles found.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
type Article = {
  slug: string
  title: string
  featureImage: string | null
  publishedAt: number | null
  categorySlug: string
  categoryName: string
}

const { data: results, error } = await useFetch<Article[]>('/api/homepage-articles')

const items: Article[] = results.value ?? []
const featured: Article | null = items[0] ?? null
const nextSix: Article[] = items.slice(1, 7)
const remaining: Article[] = items.slice(7)

const map = new Map<string, { categorySlug: string, categoryName: string, articles: Article[] }>()

for (const article of remaining) {
  const slug = article.categorySlug || 'uncategorized'
  const name = article.categoryName || 'Uncategorized'

  if (!map.has(slug)) {
    map.set(slug, { categorySlug: slug, categoryName: name, articles: [] })
  }

  map.get(slug)!.articles.push(article)
}

const remainingByCategory = Array.from(map.values())

if (error.value) {
  showError({
    statusCode: error.value.statusCode,
    statusMessage: error.value.statusMessage,
  })
}

useSeoMeta({
  title: 'Home',
  description: 'Home page',
})
</script>
