import { notices, noticesToTags } from '~~/server/db/schema'
import { useAdminRegistry } from '#layers/autoadmin/server/utils/registry'

export default defineNuxtPlugin(() => {
  const registry = useAdminRegistry()

  registry.register(notices, {
    slugFields: { slug: ['title'] },
    list: { fields: ['title', 'published', 'createdAt'] },
    formFields: ['title', 'slug', 'content', 'organizationId', 'published', 'thumbnail'],
    fields: [
      { name: 'content', type: 'rich-text', fieldAttrs: { class: 'w-full' } },
      {
        name: 'thumbnail',
        type: 'image',
        fileConfig: { prefix: 'notice/', accept: ['.jpeg', '.png', '.jpg'], maxSize: 5 * 1024 * 1024 },
      },
      { name: 'organizationId', fieldAttrs: { class: 'md:w-1/2' } },
      { name: 'published', fieldAttrs: { class: 'md:w-1/2' } },
      { name: '___tags___tagId', fieldAttrs: { class: 'md:w-1/2' } },
    ],
    m2m: { tags: noticesToTags },
  })
})
