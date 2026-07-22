import type { SitemapUrlInput } from '#sitemap/types'
import { defineSitemapEventHandler } from '#imports'
import { eq } from 'drizzle-orm'
import { listCartoons } from '~/data/cartoons'
import { articles, authors, categories, notices, tags } from '~~/server/db/schema'

function toLastmod(date: Date | string | null | undefined) {
  if (!date) {
    return undefined
  }
  return date instanceof Date ? date.toISOString() : new Date(date).toISOString()
}

function withOptionalImage(loc: string, imageUrl: string | null | undefined, lastmod?: string) {
  const entry: SitemapUrlInput = { loc, lastmod }
  if (imageUrl) {
    entry.images = [{ loc: imageUrl }]
  }
  return entry
}

export default defineSitemapEventHandler(async () => {
  const db = useDb()

  const [publishedArticles, publishedNotices, publicCategories, publicAuthors, publicTags] = await Promise.all([
    db.select({
      slug: articles.slug,
      updatedAt: articles.updatedAt,
      publishedAt: articles.publishedAt,
      featureImage: articles.featureImage,
    })
      .from(articles)
      .where(eq(articles.published, true)),
    db.select({
      slug: notices.slug,
      updatedAt: notices.updatedAt,
      createdAt: notices.createdAt,
      thumbnail: notices.thumbnail,
    })
      .from(notices)
      .where(eq(notices.published, true)),
    db.select({
      slug: categories.slug,
      updatedAt: categories.updatedAt,
      image: categories.image,
    })
      .from(categories)
      .where(eq(categories.isArchived, false)),
    db.select({
      slug: authors.slug,
      updatedAt: authors.updatedAt,
      image: authors.image,
    }).from(authors),
    db.select({
      slug: tags.slug,
      updatedAt: tags.updatedAt,
      image: tags.image,
    }).from(tags),
  ])

  const articleUrls = publishedArticles.map(article =>
    withOptionalImage(
      `/news/${article.slug}`,
      article.featureImage,
      toLastmod(article.updatedAt ?? article.publishedAt),
    ),
  )

  const noticeUrls = publishedNotices.map(notice =>
    withOptionalImage(
      `/notice/${notice.slug}`,
      notice.thumbnail,
      toLastmod(notice.updatedAt ?? notice.createdAt),
    ),
  )

  const categoryUrls = publicCategories.map(category =>
    withOptionalImage(
      `/category/${category.slug}`,
      category.image,
      toLastmod(category.updatedAt),
    ),
  )

  const authorUrls = publicAuthors.map(author =>
    withOptionalImage(
      `/author/${author.slug}`,
      author.image,
      toLastmod(author.updatedAt),
    ),
  )

  const tagUrls = publicTags.map(tag =>
    withOptionalImage(
      `/tag/${tag.slug}`,
      tag.image,
      toLastmod(tag.updatedAt),
    ),
  )

  const cartoonUrls = listCartoons().map(cartoon =>
    withOptionalImage(`/cartoon/${cartoon.slug}`, cartoon.thumb),
  )

  return [
    ...articleUrls,
    ...noticeUrls,
    ...categoryUrls,
    ...authorUrls,
    ...tagUrls,
    ...cartoonUrls,
  ] satisfies SitemapUrlInput[]
})
