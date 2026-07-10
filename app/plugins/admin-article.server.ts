import { tags, categories, authors, articles, articlesToAuthors, articlesToCategories, articlesToTags } from '~~/server/db/schema'
import { useAdminRegistry } from '#layers/autoadmin/server/utils/registry'

export default defineNuxtPlugin(() => {
  const registry = useAdminRegistry()

  registry.register(articles, {
    update: {
      route: {
        name: 'admin-article-update-lookupValue',
      },
    },
    create: {
      route: {
        name: 'admin-article-create',
      },
    },
    slugFields: {
      slug: ['title'],
    },
    formFields: ['title', 'slug', 'content',
      'headerImage', 'featureImageSource', 'featureImage', 'generateExcerpt', 'excerpt',
      'published', 'publishedAt', 'pinned', 'hideAuthorName', 'authorId'],
    fields: [
      {
        name: 'content',
        type: 'rich-text',
        fieldAttrs: {
          class: 'w-full',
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
          prefix: 'cover/',
          accept: ['.jpeg', '.png', '.jpg'],
          maxSize: 5 * 1024 * 1024, // 5MB
        },
      },
      {
        name: 'featureImage',
        type: 'image',
        fileConfig: {
          prefix: 'feature/',
          accept: ['.jpeg', '.png', '.jpg'],
          maxSize: 5 * 1024 * 1024, // 5MB
        },
      },
      {
        name: 'published',
        fieldAttrs: {
          class: 'md:w-1/2',
        },
      },
      {
        name: 'publishedAt',
        fieldAttrs: {
          class: 'md:w-1/2',
        },
      },
      {
        name: 'pinned',
        fieldAttrs: {
          class: 'md:w-1/2',
        },
      },
      {
        name: 'hideAuthorName',
        fieldAttrs: {
          class: 'md:w-1/2',
        },
      },
      {
        name: 'authorId',
        fieldAttrs: {
          class: 'md:w-1/2',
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
    list: {
      fields: [
        'title',
        'published',
        'publishedAt',
      ],
      filterFields: ['published', 'publishedAt', 'createdAt', 'updatedAt'],
    },
    m2m: {
      authors: articlesToAuthors,
      categories: articlesToCategories,
      tags: articlesToTags,
    },
  })

  registry.register(authors, {
    slugFields: {
      slug: ['name'],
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
          accept: ['.jpeg', '.png', '.jpg'],
          maxSize: 5 * 1024 * 1024, // 5MB
        },
      },
    ],
  })

  registry.register(categories, {
    slugFields: {
      slug: ['name'],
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
          prefix: 'category/',
          accept: ['.jpeg', '.png', '.jpg'],
          maxSize: 512 * 1024, // 512KB
        },
      },
    ],
  })

  registry.register(tags, {
    slugFields: {
      slug: ['name'],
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
          accept: ['.jpeg', '.png', '.jpg'],
          maxSize: 512 * 1024, // 512KB
        },
      },
    ],
  })
})
