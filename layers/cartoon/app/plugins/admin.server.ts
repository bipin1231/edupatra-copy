import { cartoons } from '~~/server/db/schema'
import { useAdminRegistry } from '#layers/autoadmin/server/utils/registry'

export default defineNuxtPlugin(() => {
  const registry = useAdminRegistry()

  registry.register(cartoons, {
    slugFields: { slug: ['title'] },
    list: { fields: ['title', 'date'] },
    formFields: ['title', 'slug', 'image', 'date'],
    fields: [
      {
        name: 'image',
        type: 'image',
        fileConfig: { prefix: 'cartoons/', accept: ['.jpeg', '.png', '.jpg'], maxSize: 5 * 1024 * 1024 },
      },
      { name: 'date', fieldAttrs: { class: 'md:w-1/2' } },
    ],
  })
})
