import type { H3Event } from 'h3'
import { BROWSER_CACHE_CONTROL, EDGE_CACHE_CONTROL } from '~~/layers/base/shared/cachePolicy'

export type EntityType = 'author' | 'category' | 'tag'

export const ARTICLE_LIST_TAG = 'articles'
export const NOTICE_LIST_TAG = 'notices'
export const ARCHIVE_OVERVIEW_TAG = 'archive'
export const CARTOON_LIST_TAG = 'cartoons'

export const ENTITY_ROOT_TAGS: Record<EntityType, string> = {
  tag: 'tags',
  category: 'categories',
  author: 'authors',
}

export function buildArticleListCacheTags(): string[] {
  return [ARTICLE_LIST_TAG]
}

export function buildHomepageCacheTags(): string[] {
  return [ARTICLE_LIST_TAG, ENTITY_ROOT_TAGS.category]
}

export function buildArchiveOverviewCacheTags(): string[] {
  return [ARCHIVE_OVERVIEW_TAG]
}

export function buildNoticeListCacheTags(): string[] {
  return [NOTICE_LIST_TAG, ENTITY_ROOT_TAGS.category]
}

export function buildCartoonListCacheTags(): string[] {
  return [CARTOON_LIST_TAG]
}

export function buildArticleCacheTags(
  articleId: number,
  tagIds: number[],
  authorIds: number[],
  categoryIds: number[],
): string[] {
  const tags = new Set<string>([
    'article',
    `article-${articleId}`,
  ])

  for (const id of tagIds) {
    tags.add(`tag-${id}`)
  }
  for (const id of authorIds) {
    tags.add(`author-${id}`)
  }
  for (const id of categoryIds) {
    tags.add(`category-${id}`)
  }

  return [...tags]
}

export function buildNoticeCacheTags(
  noticeId: number,
  tagIds: number[],
  organizationId?: number | null,
): string[] {
  const tags = new Set<string>([
    'notice',
    `notice-${noticeId}`,
  ])

  for (const id of tagIds) {
    tags.add(`tag-${id}`)
  }
  if (organizationId) {
    tags.add(`category-${organizationId}`)
  }

  return [...tags]
}

export function buildEntityCacheTag(entity: EntityType, id: number): string {
  return `${entity}-${id}`
}

export function buildEntityCacheTags(entity: EntityType, id: number): string[] {
  return [ENTITY_ROOT_TAGS[entity], buildEntityCacheTag(entity, id)]
}

export function buildEntityListCacheTags(entity: EntityType): string[] {
  return [ENTITY_ROOT_TAGS[entity]]
}

export function setCachedResponseHeaders(
  event: H3Event,
  tags: string[],
  options?: { edgeCacheControl?: string },
) {
  setResponseHeader(event, 'Cloudflare-CDN-Cache-Control', options?.edgeCacheControl ?? EDGE_CACHE_CONTROL)
  setResponseHeader(event, 'Cache-Control', BROWSER_CACHE_CONTROL)
  setResponseHeader(event, 'Cache-Tag', tags.join(','))
}
