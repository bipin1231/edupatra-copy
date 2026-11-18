import type { AdminDbType } from '#layers/autoadmin/server/utils/db'
import {
  articles,
  articlesToAuthors,
  articlesToCategories,
  articlesToTags,
  authors,
  categories,
} from '~~/server/db/schema'
import { eq, inArray } from 'drizzle-orm'
import { ARCHIVE_OVERVIEW_TAG, ARTICLE_LIST_TAG } from './cacheTags'
import { normalizeArticleSaveInput } from './articleSave'
import { purgeArticleCache, purgeCacheTags } from './purgeCache'

export const articleAdminCrudOptions = {
  roles: ['admin'],
  getAbsoluteUrl: (record: {
    slug?: string | null
    published?: boolean | null
  }) => {
    if (!record.slug || !record.published) return undefined
    return `/news/${record.slug}`
  },
  create: {
    route: {
      name: 'admin-article-create',
    },
    before: async (_db, ctx) => normalizeArticleSaveInput(ctx.data),
    after: async (db, ctx) => {
      await purgeArticleCache(db, ctx.record.id as number)
    },
  },
  update: {
    route: {
      name: 'admin-article-update-lookupValue',
    },
    before: async (_db, ctx) => normalizeArticleSaveInput(ctx.data),
    after: async (db, ctx) => {
      await purgeArticleCache(db, ctx.record.id as number)
    },
  },
  delete: {
    after: async (db, ctx) => {
      await purgeArticleCache(db, ctx.record.id as number)
    },
  },
  slugFields: {
    slug: ['title'],
  },
  formFields: [
    'title',
    'subtitle',
    {
      name: '___authors___authorId',
      type: 'relation-many',
    },
    'byline',
    'slug',
    'content',
    'headerImage',
    'headerImageCaption',
    'featureContent',
    'featureImageSource',
    'featureImage',
    'generateExcerpt',
    'excerpt',
    'published',
    'publishedAt',
    {
      name: '___categories___categoryId',
      type: 'relation-many',
    },
    {
      name: '___tags___tagId',
      type: 'relation-many',
    },
  ],
  fields: [
    {
      name: 'title',
      fieldAttrs: {
        class: 'w-full',
      },
    },
    {
      name: 'subtitle',
      fieldAttrs: {
        class: 'w-full',
      },
    },
    {
      name: '___authors___authorId',
      fieldAttrs: {
        class: 'md:w-1/2',
      },
    },
    {
      name: 'byline',
      fieldAttrs: {
        class: 'md:w-1/2',
      },
    },
    {
      name: 'content',
      type: 'rich-text',
      fieldAttrs: {
        class: 'w-full bg-white dark:bg-neutral-900',
      },
      inputAttrs: {
        disabledHeadingLevels: [1],
        // Replaces Autoadmin's embed list, so the defaults are repeated and X is added.
        embedTypes: [
          'youtube',
          'facebook',
          'linkedin',
          'pdf',
          'video',
          'audio',
          'iframe',
          'twitter',
        ],
      },
    },
    {
      name: 'generateExcerpt',
      type: 'boolean',
      label: 'Auto-generate from content',
    },
    {
      name: 'excerpt',
      type: 'textarea',
      label: 'Set manually:',
    },
    {
      name: 'headerImage',
      type: 'image',
      fileConfig: {
        prefix: 'news/cover/',
        accept: ['.jpeg', '.png', '.jpg', '.webp', '.gif', '.svg'],
        maxSize: 5 * 1024 * 1024, // 5MB
      },
      fieldAttrs: {
        class: 'md:w-1/2',
      },
    },
    {
      name: 'headerImageCaption',
      type: 'textarea',
      fieldAttrs: {
        class: 'md:w-1/2',
      },
      inputAttrs: {
        rows: 4,
      },
    },
    {
      name: 'featureContent',
      type: 'rich-text',
      label: 'Feature content',
      fieldAttrs: {
        class: 'w-full',
      },
    },
    {
      name: 'featureImage',
      type: 'image',
      fileConfig: {
        prefix: 'news/feature/',
        accept: ['.jpeg', '.png', '.jpg', '.webp', '.gif', '.svg'],
        maxSize: 5 * 1024 * 1024, // 5MB
      },
    },
    {
      name: 'publishedAt',
      fieldAttrs: {
        class: 'w-1/2',
      },
    },
    {
      name: 'published',
      fieldAttrs: {
        class: 'w-1/2',
      },
    },
    {
      name: 'bsDate',
      fieldAttrs: {
        class: 'w-1/2',
      },
    },
    {
      name: 'thumbnail',
      type: 'image',
      fileConfig: {
        prefix: 'news/thumbnail/',
        accept: ['.jpeg', '.png', '.jpg', '.webp', '.gif'],
        maxSize: 2 * 1024 * 1024,
      },
      fieldAttrs: {
        class: 'w-1/2',
      },
    },
    {
      name: '___categories___categoryId',
      fieldAttrs: {
        class: 'md:w-1/2',
      },
    },
    {
      name: '___tags___tagId',
      fieldAttrs: {
        class: 'md:w-1/2',
      },
    },
  ],
  m2m: {
    authors: articlesToAuthors,
    categories: articlesToCategories,
    tags: articlesToTags,
  },
} as const

export const articleCategoryAuthorFilterFields = [
  {
    parameterName: 'categoryId',
    label: 'Category',
    type: 'select' as const,
    options: async (db: AdminDbType) => {
      const rows = await db
        .select({
          value: categories.id,
          label: categories.name,
        })
        .from(categories)
      return rows
    },
    queryConditions: async (db: AdminDbType, value: unknown) => {
      const categoryId = Number(value)
      if (!Number.isFinite(categoryId)) return []
      const rows = await db
        .select({ articleId: articlesToCategories.articleId })
        .from(articlesToCategories)
        .where(eq(articlesToCategories.categoryId, categoryId))
      const articleIds = rows.map((r) => r.articleId)
      if (articleIds.length === 0) return [eq(articles.id, -1)]
      return [inArray(articles.id, articleIds)]
    },
  },
  {
    parameterName: 'authorId',
    label: 'Author',
    type: 'select' as const,
    options: async (db: AdminDbType) => {
      const rows = await db
        .select({
          value: authors.id,
          label: authors.name,
        })
        .from(authors)
      return rows
    },
    queryConditions: async (db: AdminDbType, value: unknown) => {
      const authorId = Number(value)
      if (!Number.isFinite(authorId)) return []
      const rows = await db
        .select({ articleId: articlesToAuthors.articleId })
        .from(articlesToAuthors)
        .where(eq(articlesToAuthors.authorId, authorId))
      const articleIds = rows.map((r) => r.articleId)
      if (articleIds.length === 0) return [eq(articles.id, -1)]
      return [inArray(articles.id, articleIds)]
    },
  },
]

export const articlePublishBulkAction = {
  label: 'Publish Selected',
  icon: 'i-lucide-check-circle',
  action: async (db: AdminDbType, rowIds: string[] | number[]) => {
    await db
      .update(articles)
      .set({ published: true })
      .where(inArray(articles.id, rowIds as number[]))
    await purgeCacheTags([ARTICLE_LIST_TAG, ARCHIVE_OVERVIEW_TAG])
    return { message: `${rowIds.length} articles published.`, refresh: true }
  },
}
