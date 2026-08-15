import { tags, categories, authors, articles } from '~~/server/db/schema'
import { useAdminRegistry } from '#layers/autoadmin/server/utils/registry'
import { purgeEntityCache } from '#layers/article/server/utils/purgeCache'
import { articleAdminCrudOptions, articleCategoryAuthorFilterFields, articlePublishBulkAction } from '../utils/articleAdminShared'
import { eq } from 'drizzle-orm'

export default defineNitroPlugin(() => {
  const registry = useAdminRegistry()

  registry.register(articles, {
    order: -99,
    ...articleAdminCrudOptions,
    list: {
      fields: [
        'title',
        'published',
        'pinned',
        'publishedAt',
      ],
      bulkActions: [articlePublishBulkAction],
      filterFields: [
        'published',
        'publishedAt',
        'updatedAt',
        ...articleCategoryAuthorFilterFields,
      ],
      defaultOrdering: 'publishedAt:desc',
      searchFields: ['title', 'byline'],
    },
  })

  registry.register(articles, {
    order: -98,
    ...articleAdminCrudOptions,
    key: 'article-drafts',
    label: 'Drafts',
    icon: 'i-lucide-file-pen',
    baseWhere: async () => [eq(articles.published, false)],
    update: {
      ...articleAdminCrudOptions.update,
      route: {
        name: 'admin-article-drafts-update-lookupValue',
      },
    },
    create: {
      ...articleAdminCrudOptions.create,
      route: {
        name: 'admin-article-drafts-create',
      },
    },
    list: {
      title: 'Drafts',
      fields: [
        'title',
        'updatedAt',
      ],
      bulkActions: [articlePublishBulkAction],
      filterFields: ['updatedAt', ...articleCategoryAuthorFilterFields],
      defaultOrdering: 'updatedAt:desc',
    },
  })

  registry.register(authors, {
    order: -69,
    roles: ['admin'],
    icon: 'lucide:user-pen',
    slugFields: {
      slug: ['name'],
    },
    create: {
      after: async (_db, ctx) => {
        await purgeEntityCache('author', ctx.record.id as number)
      },
    },
    update: {
      after: async (_db, ctx) => {
        await purgeEntityCache('author', ctx.record.id as number)
      },
    },
    delete: {
      after: async (_db, ctx) => {
        await purgeEntityCache('author', ctx.record.id as number)
      },
    },
    list: { fields: ['name'] },
    fields: [
      {
        name: 'description',
        type: 'textarea',
      },
      {
        name: 'image',
        type: 'image',
        fileConfig: {
          prefix: 'author/',
          accept: ['.jpeg', '.png', '.jpg', '.webp', '.gif'],
          maxSize: 5 * 1024 * 1024, // 5MB
        },
      },
      {
        name: 'twitterProfile',
        label: 'X (Twitter) profile',
        fieldAttrs: {
          class: 'w-full md:max-w-lg',
          placeholder: 'Full URL',
        },
      },
    ],
  })

  registry.register(categories, {
    order: -68,
    roles: ['admin'],
    sortField: 'order',
    slugFields: {
      slug: ['name'],
    },
    create: {
      after: async (_db, ctx) => {
        await purgeEntityCache('category', ctx.record.id as number)
      },
    },
    update: {
      after: async (_db, ctx) => {
        await purgeEntityCache('category', ctx.record.id as number)
      },
    },
    delete: {
      after: async (_db, ctx) => {
        await purgeEntityCache('category', ctx.record.id as number)
      },
    },
    list: { fields: ['name', 'isArchived'] },
    fields: [
      {
        name: 'order',
        type: 'number',
        // required: true, // if set to true, order field is shown in the form
        fieldAttrs: {
          class: 'md:w-1/2',
        },
      },
      {
        name: 'parentId',
        label: 'Parent category',
        fieldAttrs: {
          class: 'md:w-1/2',
        },
      },
      {
        name: 'isArchived',
        type: 'boolean',
        label: 'Archived',
      },
      {
        name: 'description',
        type: 'textarea',
      },
      {
        name: 'image',
        type: 'image',
        fileConfig: {
          prefix: 'category/',
          accept: ['.jpeg', '.png', '.jpg', '.webp', '.gif', '.svg'],
          maxSize: 512 * 1024, // 512KB
        },
      },
    ],
  })

  registry.register(tags, {
    order: -67,
    roles: ['admin'],
    slugFields: {
      slug: ['name'],
    },
    create: {
      after: async (_db, ctx) => {
        await purgeEntityCache('tag', ctx.record.id as number)
      },
    },
    update: {
      after: async (_db, ctx) => {
        await purgeEntityCache('tag', ctx.record.id as number)
      },
    },
    delete: {
      after: async (_db, ctx) => {
        await purgeEntityCache('tag', ctx.record.id as number)
      },
    },
    list: { fields: ['name'] },
    fields: [
      {
        name: 'description',
        type: 'textarea',
      },
      {
        name: 'image',
        type: 'image',
        fileConfig: {
          prefix: 'tag/',
          accept: ['.jpeg', '.png', '.jpg', '.webp', '.gif', '.svg'],
          maxSize: 512 * 1024, // 512KB
        },
      },
    ],
  })
})
