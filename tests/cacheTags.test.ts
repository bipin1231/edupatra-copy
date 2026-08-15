import { describe, expect, it } from 'vitest'
import {
  buildArticleCacheTags,
  buildHomepageCacheTags,
  buildNoticeCacheTags,
  buildNoticeListCacheTags,
} from '../layers/article/server/utils/cacheTags'

describe('cache tags', () => {
  it('tags an article with itself and related entities', () => {
    expect(buildArticleCacheTags(5, [10, 11], [2], [7])).toEqual([
      'article',
      'article-5',
      'tag-10',
      'tag-11',
      'author-2',
      'category-7',
    ])
  })

  it('tags homepage with articles and categories so either purge clears it', () => {
    expect(buildHomepageCacheTags()).toEqual(['articles', 'categories'])
  })

  it('tags a notice with org category and tags', () => {
    expect(buildNoticeCacheTags(3, [8], 4)).toEqual([
      'notice',
      'notice-3',
      'tag-8',
      'category-4',
    ])
    expect(buildNoticeListCacheTags()).toEqual(['notices', 'categories'])
  })
})
