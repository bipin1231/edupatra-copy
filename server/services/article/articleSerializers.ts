import type { articles, authors, categories, tags } from '~~/server/db/schema'
import { buildImageUrl, buildLargeThumbnailUrl } from '#layers/base/server/utils/imageUrl'
import { adToBsStr, formatNaturalTime } from '#layers/base/server/utils/nepdate'
import { resolveArticleUrl } from '#layers/base/server/utils/excerpt'

type ArticleRow = typeof articles.$inferSelect
type AuthorRow = typeof authors.$inferSelect
type TagRow = typeof tags.$inferSelect
type CategoryRow = typeof categories.$inferSelect

type ArticleListInput = Pick<ArticleRow, 'title' | 'slug' | 'excerpt' | 'bsDate' | 'thumbnail' | 'featureImage' | 'createdAt' | 'publishedAt' | 'hideAuthorName' | 'authorId'> & {
  authorName?: string | null
  authorSlug?: string | null
  authorHideName?: boolean | null
}

function getArticleDate(article: { createdAt?: Date | null, publishedAt?: Date | null }) {
  return article.publishedAt || article.createdAt || new Date()
}

function getThumbnailPath(article: { thumbnail?: string | null, featureImage?: string | null }) {
  return article.thumbnail || article.featureImage || null
}

export function toAuthorDict(article: ArticleListInput) {
  if (article.hideAuthorName || !article.authorId || article.authorHideName) {
    return undefined
  }
  if (!article.authorName || !article.authorSlug) {
    return undefined
  }
  return { name: article.authorName, slug: article.authorSlug }
}

export function toArticleExcerpt(article: ArticleListInput) {
  const date = getArticleDate(article)
  return {
    title: article.title,
    slug: article.slug,
    bs_date: article.bsDate || adToBsStr(date),
    excerpt: article.excerpt,
    thumbnail: buildImageUrl(getThumbnailPath(article), 'snippet'),
  }
}

export function toArticleExcerptAgo(article: ArticleListInput) {
  const date = getArticleDate(article)
  return {
    title: article.title,
    slug: article.slug,
    natural_time: formatNaturalTime(date),
    excerpt: article.excerpt,
    thumbnail: buildImageUrl(getThumbnailPath(article), 'snippet'),
  }
}

export function toArticleAgo(article: ArticleListInput) {
  const date = getArticleDate(article)
  return {
    title: article.title,
    slug: article.slug,
    natural_time: formatNaturalTime(date),
    thumbnail: buildImageUrl(getThumbnailPath(article), 'snippet'),
  }
}

export function toArticleFeature(article: ArticleListInput) {
  const date = getArticleDate(article)
  const thumbnailPath = getThumbnailPath(article)
  return {
    title: article.title,
    slug: article.slug,
    natural_time: formatNaturalTime(date),
    thumbnail: buildImageUrl(thumbnailPath, 'snippet'),
    large_thumbnail: buildLargeThumbnailUrl(thumbnailPath),
    author: toAuthorDict(article),
  }
}

export function toArticleSnippet(article: ArticleListInput) {
  return {
    title: article.title,
    slug: article.slug,
    thumbnail: buildImageUrl(getThumbnailPath(article), 'snippet'),
  }
}

export function toArticleEdusanjal(article: Pick<ArticleRow, 'title' | 'slug' | 'excerpt'>) {
  return {
    title: article.title,
    url: resolveArticleUrl(article.slug),
    description: article.excerpt,
  }
}

export function toArticleDetail(
  article: ArticleRow,
  related: { tags: Pick<TagRow, 'name' | 'slug'>[], author?: Pick<AuthorRow, 'name' | 'slug' | 'hideAuthorName'> | null },
  recommended: { related: ArticleListInput[], fresh: ArticleListInput[] },
) {
  const date = getArticleDate(article)
  const author = article.hideAuthorName || !related.author || related.author.hideAuthorName
    ? undefined
    : { name: related.author.name, slug: related.author.slug }

  return {
    title: article.title,
    author,
    bs_date: article.bsDate || adToBsStr(date),
    excerpt: article.excerpt,
    content: article.content,
    header_image: buildImageUrl(article.headerImage, 'header'),
    tags: related.tags.map(tag => ({ name: tag.name, slug: tag.slug })),
    recommended: {
      related: recommended.related.map(toArticleSnippet),
      new: recommended.fresh.map(toArticleSnippet),
    },
    thumbnail: buildImageUrl(getThumbnailPath(article), 'og'),
    url: resolveArticleUrl(article.slug),
  }
}

export function toAuthorV1(author: AuthorRow) {
  return {
    name: author.name,
    english_name: author.englishName,
    subtitle: author.subtitle,
    photo: buildImageUrl(author.image, 'square'),
    description: author.description,
  }
}

export function toTagV1(tag: TagRow) {
  return {
    name: tag.name,
    english_name: tag.englishName,
    slug: tag.slug,
  }
}

export function toCategoryV1(category: CategoryRow) {
  return {
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: buildImageUrl(category.image),
  }
}

export function toModernArticleListItem(article: ArticleListInput) {
  const date = getArticleDate(article)
  return {
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    featureImage: buildImageUrl(getThumbnailPath(article), 'snippet'),
    publishedAt: date,
  }
}

export function toModernArticleDetail(
  article: ArticleRow,
  related: {
    tags: Pick<TagRow, 'name' | 'slug'>[]
    categories: Pick<CategoryRow, 'name' | 'slug' | 'description' | 'image'>[]
    authors: Pick<AuthorRow, 'name' | 'slug' | 'description' | 'image'>[]
  },
) {
  return {
    id: article.id,
    title: article.title,
    content: article.content,
    excerpt: article.excerpt,
    headerImage: buildImageUrl(article.headerImage, 'header'),
    featureImage: buildImageUrl(getThumbnailPath(article), 'og'),
    publishedAt: article.publishedAt,
    updatedAt: article.updatedAt,
    tags: related.tags,
    categories: related.categories,
    authors: related.authors.map(author => ({
      ...author,
      image: buildImageUrl(author.image, 'square'),
    })),
  }
}
