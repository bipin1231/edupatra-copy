import { ads, siteSettings } from '~~/server/db/schema'
import { useAdminRegistry } from '#layers/autoadmin/server/utils/registry'

export default defineNuxtPlugin(() => {
  const registry = useAdminRegistry()

  registry.register(ads, {
    list: { fields: ['title', 'slot', 'enabled', 'start', 'end'] },
    formFields: ['title', 'slot', 'url', 'file', 'enabled', 'start', 'end'],
    fields: [
      {
        name: 'file',
        type: 'image',
        fileConfig: { prefix: 'bfs/', accept: ['.jpeg', '.png', '.jpg', '.gif'], maxSize: 2 * 1024 * 1024 },
      },
      { name: 'slot', fieldAttrs: { class: 'md:w-1/2' } },
      { name: 'enabled', fieldAttrs: { class: 'md:w-1/2' } },
      { name: 'start', fieldAttrs: { class: 'md:w-1/2' } },
      { name: 'end', fieldAttrs: { class: 'md:w-1/2' } },
    ],
  })

  registry.register(siteSettings, {
    list: { fields: ['id', 'currentColumnTagId', 'updatedAt'] },
    formFields: ['currentColumnTagId'],
    fields: [
      { name: 'currentColumnTagId', label: 'Current column tag' },
    ],
  })
})
